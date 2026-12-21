# Phase 3 verification report: local Supabase testing

- **Date:** 2026-12-06
- **Branch:** `feat/phase-3-accounts` (uncommitted)
- **Scope:** everything below ran against Bully's **local** Supabase stack in Docker (project `bully`, ports 553xx), using synthetic accounts (`@test.local`) and fake financial data.
- **Nothing remote was touched:**
  - no hosted Supabase project, PlugdIN or Bully
  - no remote migrations
  - no paid resources
  - nothing committed, pushed or deployed
- **PlugdIN's local stack** (`supabase_*_pluggedin`, ports 543xx) was already running. It was left alone, and Bully was moved to its own ports.

## Summary

| Suite | Result |
|---|---|
| Migrations: fresh database (9 files) | **Pass** |
| Migrations: upgrade of a representative foundation-era database (normal + orphan-profile variants) | **Pass** after fixes (initially failed on the orphan variant) |
| Database security tests (pgTAP, 7 files) | **566 / 566 pass** |
| Auth integration tests (Node, real local Auth + Edge Functions) | **17 / 17 pass** after fixes (3 initially failed) |
| App sync / merge tests (Jest, real modules against the local stack) | **25 / 25 pass** after fixes (2 reproduced real bugs) |
| `npm run verify` (typecheck + lint) | **Pass**: 0 errors, 17 old warnings |
| `expo export` (Android + iOS bundles) | **Pass** |

There are **no skipped tests** in the suites. Areas that could not be tested locally are listed under *Not tested*.

### How to rerun

```
# repo root, Docker running
npx supabase@2 start
npx supabase@2 db reset
npx supabase@2 functions serve        # separate terminal, for delete-account
npx supabase@2 test db supabase/tests/0*.test.sql
node --test --test-concurrency=1 supabase/tests/integration/
cd mobile && npx jest --runInBand && npm run verify
```

Pass the pgTAP paths explicitly. The upgrade fixture lives in `supabase/fixtures/` and is **not** a test: it commits data.

The local Auth limits are 2 emails per hour and 30 anonymous sign-ins per hour per IP. That allows roughly 5–7 full runs per hour before the rate limits trip.

## Results by requirement

1. **Migrations on a fresh and on an existing database:** pass.
   - **Fresh:** all 9 apply in order.
   - **Existing:** the database was reset to the foundation migration and loaded with `supabase/fixtures/representative_pre_phase2.sql`:
     - 3 users: permanent, permanent, anonymous
     - manual and bank transactions, a custom category, and a legacy finance subscription with no `client_id`
     - a client-written Plus entitlement and an "active" Stripe Plus subscription
     - a group with a post
     - streak, deadline, workout and AI rows

     Then the 8 later migrations were applied. All rows survived: 5 transactions including 1 bank, 2 members, 1 post. 11 builtin categories were seeded. The finance `client_id` constraint is NOT VALID, as intended.
   - **Orphan variant** (one user's profile deleted): this originally **aborted** Phase 2 on the new `group_members → profiles` foreign key. It rolled back atomically, but it would have blocked deployment. It is fixed (bug 1) and now passes.
2. **Anonymous auth and permanent upgrades:** pass.
   - Anonymous sign-in sets `is_anonymous` in the JWT and creates a profile.
   - Email upgrade through the real code email (via Mailpit) keeps the **same user id and data**, and the JWT flips to permanent.
   - Upgrading to an email that already has an account returns `email_exists` (the app's conflict path).
   - Wrong and reused codes are rejected.
   - A client can't fake `is_anonymous` through user metadata.
   - Apple and Google need real devices and accounts (see the device testing section).
3. **Merging into an existing account:** pass after a fix.
   - The existing account keeps all its server data.
   - The phone's new items are added exactly once:
     - deadlines matched by title, date and note
     - gym logs matched by signature
     - study progress takes the per-day max
     - PRs take the max
   - Re-running the merge adds nothing.
   - Bank rows are never uploaded and the existing account's bank rows are unchanged.
   - **Bug 2** was found and fixed here: data loss when the anonymous user had already synced.
4. **RLS across affected tables:** pass.
   - RLS is on for all 29 public tables.
   - Own-row isolation holds for 25 user-owned tables, for both anonymous and permanent users, on select, insert, update and delete.
   - The `anon` role gets nothing.
   - Server-owned tables are not client-writable:
     - `entitlements`
     - plus `subscriptions`
     - `bank_accounts`
     - `ai_recommendations`
     - `ai_events` (insert own only)
     - system rows in the 5 shared tables
5. **Cross-account access and transfer:** pass.
   - User A can't read, write or delete user B's rows.
   - Id collisions in `sync_finance_state` (transactions, categories, subscriptions) are skipped without touching B.
   - A reference to B's category becomes `uncategorized`.
   - Group content is hidden from non-members.
   - Entries can't point at another group's challenge.
   - `delete-account` deletes only the caller.
   - A merge never writes to the previous anonymous account.
   - A push aborts if the session user changes mid-run.
6. **Server-side bank restrictions:** pass.
   - Anonymous users can't see their own `bank_accounts` or bank transactions, even when rows exist.
   - After upgrade they see their own.
   - No client can insert or update bank rows, or relabel manual and bank in either direction.
   - `sync_finance_state` forces `manual` and never deletes or overwrites bank rows.
   - Anonymous manual finance still works.
7. **Account deletion and cleanup:** pass.
   - Requests with no token, or with only the anon key, are refused.
   - The caller and every row they own are deleted, and other users are untouched.
   - The deleted user's token stops working.
   - An owner of a group with other members gets 409 `owns_group_with_members`.
   - Every foreign key to a user is `ON DELETE CASCADE`.
   - `cleanup_stale_anonymous_users`:
     - deletes only stale anonymous users
     - keeps users with recent sessions, refresh tokens or sign-ins
     - keeps users with an active entitlement, and owners of populated groups
     - refuses a `max_age` under 7 days
     - can only be run by the service role
8. **Session expiry, refresh and logout:** pass.
   - Refresh rotates tokens.
   - A token two generations old is rejected (`refresh_token_already_used`).
   - Sign-out revokes the refresh token, and `getUser` rejects the old access token.
   - Expired or forged JWTs get 401 from the data API.
   - On the phone, the encrypted store survives refresh (re-encrypted), relaunch and sign-out (cleared), and migrates a plain legacy session.
   - Behavior notes are under remaining security concerns.
9. **Interrupted merges, concurrency and retries:** pass.
   - A merge that fails midway, or entirely offline, pushes nothing and stays pending. After relaunch, a plain seed still merges (it doesn't replace the account's data), including data added "from another device" meanwhile.
   - The app being killed after the session switch is recovered through the switch marker. A cancelled sign-in drops the marker.
   - Concurrency:
     - The switch waits for an in-flight seed.
     - Plain seeds are refused during the switch.
     - Concurrent merges share one run.
     - A merge requested during a plain seed is honored.
   - Offline writes set dirty flags and are flushed before the next remote read.
10. **Regression (Gym, Finance, Student):** pass.
    - Each flow was run both with no backend and with sync on, checking the server after each write:
      - expense add, edit and delete; budget
      - shopping list stays local only
      - gym log, performance, active session and workout counter
      - deadlines add, update and delete
      - study session record
    - First-launch seeding is idempotent.

## Bugs found and fixed

| # | Severity | Bug | Fix | Verified by |
|---|---|---|---|---|
| 1 | High (blocks deployment) | Upgrading a database where any user lacks a profile row aborted the Phase 2 migration (new foreign key). | New migration `20261202115900_backfill_missing_profiles.sql`, ordered before Phase 2. It creates the missing profiles without using the email for names. | Orphan upgrade variant |
| 2 | **Critical (data loss)** | Signing in to an existing account after the anonymous user had synced once (the normal case): their expenses, income and custom categories were **silently dropped**, and a custom study set made the merge **fail on every launch**. Cause: these ids are global primary keys, and re-sent ids collided with the anonymous user's own server rows. | `financeStorage.ts` and `studyContentStorage.ts` merge: items the account doesn't have get fresh ids, and expenses are re-pointed to their category's new id. Items the account already has keep their id, so retries don't duplicate. | Jest `accountMerge` (2 regression tests), `interruptedMerge`, `seedConcurrency` |
| 3 | **High (account takeover)** | Pre-account takeover: anyone could sign up someone else's email with a password. When the owner later signed in with an email code, the attacker's password still worked. | Migration `20261206150000_phase3_signup_hook.sql` and `[auth.hook.before_user_created]` in `config.toml`: only anonymous, Apple and Google sign-ups are allowed. Email accounts come only from upgrading. | Auth tests (sign-up refused; takeover blocked) |
| 4 | High (privilege) | Plus grants written by the old client (before Phase 2 locked the tables) were still trusted after upgrade: a client-written `entitlements` row and an "active" Stripe Plus subscription. | Migration `20261206140000_phase3_revoke_untrusted_plus.sql` deactivates Plus rows not from RevenueCat. Rows are kept for audit. | Representative upgrade (`plus_active=0`) |
| 5 | Medium (privacy) | Group peers could see each other's email prefix, because new profiles defaulted the username and display name to it. | Migration `20261206160000_profiles_no_email_usernames.sql`: no email-derived names, and existing ones are cleared. | pgTAP 05, representative upgrade (`email_usernames=0`) |
| 6 | Medium (feature broken) | The email code upgrade and sign-in couldn't work: the default Supabase templates send a link with no 6-digit code. | `supabase/templates/email_change.html` and `magic_link.html` with `{{ .Token }}`, wired in `config.toml`. Same change needed in the dashboard. | Auth test "email upgrade via code" |
| 7 | Low (build/repo) | The root `.gitignore` ignores `*.html`, so the email templates would have been left out of the commit. | Added `!supabase/templates/*.html` | `git status` |
| 8 | Low (test safety) | `supabase test db` with no arguments would also run the upgrade fixture, which commits data. | Fixture moved to `supabase/fixtures/` | — |

## Remaining security concerns (not fixed; most need a decision)

1. **Group joins aren't controlled.** Anyone who knows a group's UUID can join it and read its posts and members' profiles. Owners can't remove members or moderate posts. *(Pinned by pgTAP 05.)*
2. **Peers see the full profile row.** Usernames are no longer derived from email, but expose only name and avatar to peers, through a view or RPC.
3. **Group-owner deletion is refused, not solved.** Ownership transfer or closing the group is a product decision.
4. **Cross-user foreign-key references (low).** A user can point their own rows at another user's row id, for example an exercise log at someone else's workout session. This only affects the referrer's data, and ids are random. Fix with ownership checks in `WITH CHECK`, or composite foreign keys.
5. **Refresh-token reuse.** Supabase tolerates reuse of the immediately previous token (by design, for lost responses). Detected reuse of older tokens is refused but **does not end the session**. This is platform behavior; it is mitigated by the encrypted storage on the phone.
6. **Google ID tokens with no nonce** (`skip_nonce_check`): a leaked token can be replayed for about an hour. Standard for native Google sign-in.
7. **The sign-up hook lets Admin-API creations through**, detected by the missing client IP in the hook event. Confirm on hosted that end-user requests always carry an IP. If not, tighten the hook to reject everything except anonymous, Apple and Google.
8. **`delete-account` has to-dos:**
   - Apple token revocation (required by App Store review)
   - RevenueCat subscriber deletion
   - no recent-auth check
9. **The finance cache is in plain AsyncStorage.** Only the session is encrypted.
10. **The bank-connect UI isn't gated in the app**, and `plaidClient` sends a client-supplied user id to the external backend. The database gate holds, but the external backend (not in this repo) must check `is_anonymous` itself.
11. **CAPTCHA isn't configured.** The provider is undecided. Auth rate limits are on but at local defaults.
12. **anon queries on group tables return 42501 instead of empty results** (cosmetic; access is still denied).

## Not tested (needs devices, accounts or hosted setup)

- **Sign in with Apple and Google:** real ID tokens, `linkIdentity` upgrade, conflict path, nonce handling. Needs a development build, an Apple Developer account and Google OAuth clients.
- **The account screens on a device:** layout in light and dark mode, VoiceOver and TalkBack labels, keyboard handling on the code screen, the delete-account dialog.
- **SecureStore and Keychain on real iOS and Android:** the `AFTER_FIRST_UNLOCK` behavior, background refresh while locked, reinstall and restore.
- **RevenueCat:** purchase, restore, `logIn` on account switch, webhook to Supabase. Needs store sandbox accounts.
- **Real email delivery** through a production SMTP provider, plus spam placement.
- **Hosted Auth settings:** the hook, templates, CAPTCHA and rate limits on the staging project (needs approval to restore it).
- **AuthBootstrap and app-foreground timing** with the native Apple and Google sheets: covered by logic tests, not observed on a device.

## Production readiness

**Not ready for production. Ready for a staging deployment after review.**

- The server side is in good shape: security rules, the merge logic and the migrations are now covered by 608 automated checks, and every verified bug is fixed.
- **Blocking before public launch:**
  - device testing of the Apple, Google and email flows
  - the hosted dashboard setup: hook, templates, SMTP, manual linking, CAPTCHA
  - Apple token revocation on delete
  - a decision on group ownership and invites
- Staging needs your approval to restore Bully Alpha, at about $10 a month while it's active.

## Files modified in this testing pass

**New migrations**
- `supabase/migrations/20261202115900_backfill_missing_profiles.sql`
- `supabase/migrations/20261206140000_phase3_revoke_untrusted_plus.sql`
- `supabase/migrations/20261206150000_phase3_signup_hook.sql`
- `supabase/migrations/20261206160000_profiles_no_email_usernames.sql`

**Config**
- `supabase/config.toml`:
  - local ports moved to 553xx
  - email confirmations stay on
  - code email templates
  - before-user-created hook
- `supabase/templates/email_change.html`, `supabase/templates/magic_link.html`
- `.gitignore` (template exception)

**App fix**
- `mobile/src/features/finance/services/financeStorage.ts` (fresh ids for phone-only items on merge)
- `mobile/src/features/student/services/studyContentStorage.ts` (same)

**Tests (new)**
- `supabase/tests/01–07_*.test.sql`
- `supabase/tests/integration/auth_flows.test.mjs`
- `supabase/fixtures/representative_pre_phase2.sql`
- Jest setup:
  - `mobile/jest.config.js`
  - `mobile/jest/setup.ts`
  - `mobile/src/testing/localStack.ts`, `mobile/src/testing/fixtures.ts`
- Jest tests: `mobile/src/services/supabase/__tests__/` and `mobile/src/services/sync/__tests__/`
- `mobile/package.json`: Jest dev dependencies, plus the `test` and `test:integration` scripts

**Docs**
- `docs/setup/phase-3-accounts.md` (migration list, hook, templates, local ports)
- this report

All other Phase 3 changes were made before this testing pass. The `git status` on the branch shows the full list.
