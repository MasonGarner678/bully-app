# Phase 3 security remediation and regression hardening

- **Date:** 2026-12-07
- **Branch:** `feat/phase-3-accounts`
  - It sits on top of PR #3 (`a8a1ad6`).
  - Every change is **uncommitted**.
- **Scope:** targeted remediation only, with no new product features.
- **Nothing was done to anything outside this machine.** No commit, push, merge, deploy or remote migration. Bully Alpha was not restored. No hosted user records were accessed. PlugdIN and its infrastructure were not touched. No paid resources were provisioned, and Turnstile was not integrated.
- **Sources:**
  - Original findings: `docs/verification/phase-3-security-review-2026-12-07.md` (findings H1–H5 and M1–M14).
  - A second independent review of this work is summarized in §7.

---

## 1. Findings addressed

| ID | Finding | Status |
|---|---|---|
| B1–B4 | Commit blockers (ignore rules, native folders, setup doc, test helpers in `src/`) | Fixed (round 1) |
| H1 | A finance write in flight during an account switch could wipe the target account's data | Fixed: fence, writes bound to their user, bounded drain |
| H2 | A lost or corrupted session leads to a new account and silent data loss | Fixed: no new account without the user's explicit choice; sign-in restores sync |
| H3 | Legacy password accounts allow account takeover | Fixed: remediation in the migration; reproduced with synthetic users |
| H4 | Apple token not revoked on deletion | **Not fixed.** Release requirement R1 |
| H5 | Google sign-in crashes when the native SDK is unavailable | Fixed |
| M1 | Kill window during the merge handoff | Fixed (round 1) |
| M2 | Non-atomic study sync | Fixed (`sync_study_content` RPC) |
| M3 | Untrusted legacy Plus grants | Fixed: all revoked; one-shot; audited |
| M4 | A password can be added as a hidden login | Fixed: DB trigger. Hidden login via identity linking also closed (new, S3) |
| M5 | The hook could fail open | Fixed: fail-closed hook |
| M10 | Account screen crashes in Expo Go | Fixed (same fix as H5) |
| M11–M13 | Push procedure gaps (migration order, backup step, `config push`) | Documented in the setup doc |
| New (review round 2) | Sync after a recovery sign-in, user-binding of writes, linking, category isolation, concurrency, dead end for a lost anonymous account, fence hang | Fixed. See §7 |
| M6, M7, M8, M9, M14 | Group self-join; env/project mismatch; post-delete navigation; VoiceOver errors; bank row copy | **Not in scope.** Still open (see §8) |

Also new: a concurrent or duplicate sign-in guard, and "Start syncing as a new account" for a lost anonymous account.

## 2. Root causes

- **H1.**
  - Storage modules check `isRemoteReady()` and only then send requests. Nothing tied a request to the user it was prepared for.
  - So a request built for user A could run with B's JWT after a switch.
  - The server RPC's `p_expected_user` was filled in at send time, so it always matched the session.
- **H2.**
  - "No session" was treated as "new user", in two places:
    - `ensureSession` signed in anonymously over a session it could not read.
    - Seeded markers were ignored.
  - The server silently skipped ids owned by another user and reported success.
  - Edits made while signed out were never marked dirty, so remote-first reads overwrote them after signing back in.
- **H3 and M4.** Bully never uses passwords, but GoTrue accepted them on every path: sign-up before the hook, `updateUser`, and the Admin API.
- **M5.** The hook allowed any creation without an IP address, a field GoTrue does not guarantee. It also crashed on non-boolean `is_anonymous` (shown by the old schema: `invalid input syntax for type boolean`).
- **M3.** Before Phase 2, clients could write `source` and `provider` themselves, so the earlier revocation trusted forged values.
- **H5.** `@react-native-google-signin/google-signin` v17 calls `TurboModuleRegistry.getEnforcing('RNGoogleSignin')` on import, and the app imported it at top level. On iOS, signing in without the URL scheme is a native crash that JavaScript cannot catch.
- **Category isolation (new).** Foreign keys ignore RLS. `ON DELETE SET NULL` let one user's sync modify another user's rows.

## 3. Changes and affected files

**Database (new, uncommitted migrations):**
- `supabase/migrations/20261207120000_guarded_sync_rpcs.sql`
  - `sync_finance_state(p_expected_user, …)`. The old 3-argument version is dropped.
  - `sync_study_content(p_expected_user, p_sets)`.
  - `sync_user_mismatch` and `sync_id_conflict` refusals.
  - A per-user advisory lock serializes syncs.
  - The `enforce_own_category` trigger on `transactions` and `shopping_items`. Existing cross-account references are cleared.
- `supabase/migrations/20261207130000_auth_hardening.sql`
  - Fail-closed `hook_before_user_created`.
  - `block_auth_passwords` trigger: drops passwords on insert and refuses password changes.
  - `block_identity_linking` trigger: Apple/Google only for users with no identity yet.
  - `security_remediation_log`: owner-only audit table.
  - `remediate_legacy_password_accounts()` runs inside the migration and is audited.
  - `revoke_untrusted_plus_grants()` is one-shot and audited.
- `supabase/config.toml`: `secure_password_change = true`.

**Client (`mobile/`):**
- Request fence and binding to the right account:
  - `src/services/supabase/requestFence.ts`: drain bounded at 10 s, then abort.
  - `src/services/supabase/client.ts`.
  - `src/services/sync/remoteReady.ts`: `getRemoteReadyUserId()` is false while a merge or switch is pending; no stale cache.
  - `src/services/sync/seedMarkers.ts`: all sync markers in one place.
  - `src/services/sync/initialSeed.ts`: switches always merge; stale markers are dropped.
  - `src/features/finance/services/financeStorage.ts` and `src/features/student/services/studyContentStorage.ts` bind each write to its user.
  - `src/services/data/financeService.ts`, `studentService.ts` and `userService.ts` take an `expectedUserId` / `asUserId`.
- Session:
  - `src/services/supabase/secureSessionStorage.ts`: v2 marker format; a wrong key reads as null; a keychain error sets a flag.
  - `src/services/auth/session.ts`:
    - no new account over a lost or unreadable session;
    - `allowNewAccountOnce`;
    - `needsSignIn` and `hadSavedAccount`;
    - recovery state on auth events.
- Accounts: `src/services/auth/accountUpgrade.ts`.
  - One sign-in at a time.
  - Begin is inside the try.
  - Lost-session upgrades are routed to sign-in.
  - No sign-in over an unreadable keychain.
  - `startNewSyncedAccount`.
- Google:
  - `src/services/auth/nativeIdTokens.ts`: lazy, probed import of Google Sign-In; iOS gated on a build flag.
  - `app.config.ts`: the iOS URL scheme is derived from the client id; `extra.googleIosUrlScheme`.
- UI:
  - `app/account/index.tsx`: sign-in mode when recovering; restart section; Delete hidden without a session.
  - `app/(tabs)/profile.tsx`: routes to sign-in when recovering.
  - `src/features/account/components/AccountStatusCard.tsx`, `RestartSyncSection.tsx` (new), `services/accountLabels.ts`.

**Hygiene:**
- `.gitignore` and `mobile/.gitignore`: credentials, signing keys, `/ios`, `/android`.
- Test helpers moved to `mobile/jest/testing/` (`@test/*` alias).

## 4. Regression tests added or repaired

**pgTAP (`supabase/tests/`)**
- **`04`:**
  - mismatch, missing user and foreign transaction or category ids are refused;
  - cross-account category references are refused, with the same error for a missing id (no existence probe);
  - A's sync no longer changes B's rows;
  - the advisory lock is present.
  - *Repaired:* removed a vacuous "nothing written" check. `throws_ok` runs in its own subtransaction, so that check could never fail.
- **`08`:** study sync guard, conflict, atomic replace, idempotency, B untouched.
- **`09`:**
  - 14 hook event shapes, including null, malformed and spoofed `user_metadata`;
  - both triggers installed;
  - synthetic legacy users a–f, plus their sessions and refresh tokens;
  - audit rows recorded;
  - forged Plus grants revoked;
  - the one-shot leaves a later webhook grant alone;
  - privileges on the audit table and functions.
- **`03` / `06`:** grants; the unguarded signature is gone.

**Integration, against real GoTrue (`supabase/tests/integration/`)**
- `auth_hardening.test.mjs`:
  - **H3 reproduction:** the attacker logs in with the password. After remediation the password fails, the stolen refresh token dies, and the owner gets the same id by email code.
  - Pre-registration deleted, freeing the email.
  - **M4:** `updateUser({password})` refused for permanent and anonymous users; Admin API passwords dropped or refused.
  - **Linking:** Apple/Google refused on a saved account; allowed for an anonymous upgrade.
  - Triggers exercised as `supabase_auth_admin` (GoTrue's role).
  - **M5:** spoofed `user_metadata` refused with the hook's exact 403; anonymous sign-in still works.
- `auth_flows.test.mjs`:
  - *Repaired:* the pre-account-takeover test used to return early and pass vacuously.
  - Refusals now assert the hook's 403 and message, not just any error, which could have been a rate limit.

**Jest (`mobile/`)**
- **`syncSafety.test.ts`:**
  - **H1:** the write is held in flight. The switch now provably *waits* for it (*repaired*: the drain was untested); its RPC is never sent.
  - **H2, lost key:** no sign-up request, local and server data intact, `needsSignIn`, upgrade refused.
  - **H2, saved account:** signing in again merges the edits made while signed out.
  - **H2, keychain unreadable:** no new user; ciphertext kept.
  - **Ids owned by another user:** falls back to a merge.
  - **Lost anonymous account:** nothing happens across relaunches until the user chooses; then the data goes to a new account, A is untouched, and the flag is one-shot.
  - **Recovery sign-in whose merge fails:** the phone stays local-only, keeps the edits made while signed out, and merges later.
  - **A write bound to A, sent with B's session:** refused; B's transactions, mode state and streak are unchanged.
  - **Hung request:** the fence waits, then gives up.
  - **M1:** kill window.
- **`accountSwitchGuard.test.ts`** (new): a second sign-in during the first is refused and does not end the first one's switch (fence stays closed, plain seeds skipped).
- **`nativeIdTokens.test.ts`** (new):
  - Native module missing: the import doesn't crash and Google is unavailable.
  - The registry reports the module but the import throws: caught (*added* after QA).
  - iOS without the URL scheme: Google is never offered.
  - Android and iOS with the scheme: Google is offered.
  - URL scheme derived from the client id.
- **`storageRegression.test.ts`:** *repaired*. The "local-only build makes no network calls" check now counts calls. A throwing hook was swallowed by the storage modules.
- **`secureSessionStorage.test.ts`:** wrong key, malformed data, keychain flag, cleanup of a leftover plain copy.
- **`accountMerge.test.ts`:** *repaired* (round 1). The category remap is now asserted, and the "second merge" does a real second pass.

## 5. Before/after evidence

| Fix | Before (vulnerable code or schema) | After |
|---|---|---|
| H3 legacy passwords | Without the migration: the attacker's `signInWithPassword` **succeeded** (the test reached the remediation call); `remediate_…` did not exist | Password refused; refresh token not 200; owner keeps the same id |
| M4 password backdoor | Without the migration: `updateUser({ password })` **succeeded**; the Admin API stored the password | Both refused or dropped |
| M5 hook | Old hook: `email sign-up, no ip -> {}` (**allowed**); `null event -> {}` (**allowed**); `is_anonymous:"maybe"` → **exception** | All refused with 403 (14 event shapes) |
| H2 silent skip (server) | Old `sync_finance_state`: B's payload with A's transaction id returned **no error**, stored 1 of 2 rows, A's row untouched (silent loss) | `sync_id_conflict`; nothing written; the client falls back to a merge |
| Category isolation | Test 04 with the trigger dropped: **6 failures**, including "B's row unchanged by A's sync" | Passes |
| Identity linking | Trigger dropped: "Apple identity added to a saved account" **failed** | Passes |
| H1 fence | Fence reverted: syncSafety H1 fails (round 1) | Passes |
| H2 client (no new account) | Guard disabled: both lost-key tests fail (a new user id is created) | Pass |
| H2 client (switch merges) | Old skip-when-seeded: offline income 4242 **lost** (`[12.5, 45.67, 80, 500, 2000]`) | Merged |
| Merge pending blocks remote use | Check removed: "recovery whose merge fails" test **fails** | Passes |
| Writes bound to their user | `expectedUserId` ignored: the "bound to the account" test **fails** | Passes |
| Sign-in guard | Guard disabled: accountSwitchGuard **fails** | Passes |
| H5 Google | Original top-level import: **4 of 8** tests fail with `TurboModuleRegistry.getEnforcing(...): 'RNGoogleSignin' could not be found.` | 9/9 pass |

**How the evidence was produced:**
- **DB:** the two new migrations were moved out, followed by `db reset`, then the tests and SQL probes. The migrations were then restored and the DB reset again.
- **Client:** single-line mutations, restored and checked byte-for-byte with `cmp`.
- **QA reviewer's own mutation run:** 9 mutations. Three survived: the fence drain, the Google probe, and the Google try/catch. All three now have tests (§4).

## 6. Complete test results

Final run on 2026-12-07, after `supabase db reset`. Local stack only.

| Suite | Result |
|---|---|
| pgTAP 01–09 | **642/642 pass** (9 files) |
| Integration (`node --test --test-concurrency=1 supabase/tests/integration/`, edge functions served) | **28/28 pass** |
| Jest (`npx jest`) | **48/48 pass** (9 suites) |
| `npm run verify` | typecheck OK; lint **0 errors**, 17 warnings (pre-existing, files not touched here) |
| `npx expo export --platform android` | OK; no test helpers in the bundle |

## 7. Independent reviewer findings (round 2, on this code)

Four reviewers worked in isolation: security, database, mobile, and QA. Each read the actual diff and tests and was given no summary.

**Security**
- **Stale write lands in the new account.** Fixed: writes are bound to their user.
- **`isRemoteReady` ignores a pending merge.** Fixed.
- **Hidden login via `linkIdentity`.** Fixed with a trigger.
- **Plus revocation could hit genuine grants.** Fixed: one-shot plus audit.
- **Migration comment wrong:** the hook *does* run for `/admin/generate_link`. Fixed, and documented that admin invites for new emails get a 403.
- **Not tested:** Apple/Google sign-up through the hook (needs a staging check). Open.
- **Google nonce skipped; access JWTs outlive remediation for up to 1 h.** Documented as accepted risks.

**Database**
- **Cross-account category references.** Fixed.
- **No audit of the remediation.** Fixed.
- **Concurrent sync deadlock or stale overwrite.** Fixed with the advisory lock.
- **Unguarded budget/streak upserts.** Fixed: bound to the user.
- **Vacuous pgTAP check.** Removed.
- **Pre-takeover accounts made while confirmation was off are kept** (password cleared). The real owner then signs into an account the attacker created. Documented; founder decision D2.
- **Duplicate ids in one payload give a permanent error.** Open, low.

**Mobile**
- **Lost anonymous account had no way out.** Fixed: explicit "Start syncing as a new account".
- **Pending merge ignored by storage reads.** Fixed.
- **Profile routed recovery into upgrade mode; Delete shown without a session.** Fixed.
- **`needsSignIn` lost on auth events.** Fixed.
- **Fence could hang forever.** Fixed: bounded.
- **`beginAccountSwitch` outside the try.** Fixed.
- **Sign-in over a locked keychain.** Fixed: refused.
- **The iOS Google gate reads the JS manifest, not the binary.** The EAS build and update environments must match. Documented; open.
- **Orphan anonymous user if the key write fails during sign-up.** Open, low.

**QA**
- **Suite results:** 43/43 Jest, 626 pgTAP and 25/25 integration at review time.
- **Fixed:** drain untested, Google probe untested, local-only check that could not fail, assertions that accepted any error.
- **Still weak:**
  - Tampered or truncated ciphertext tests.
  - `SecureStore.setItemAsync` failure on first launch.
  - The client side of invalid entitlements.
  - GoTrue hook timeout.
  - Global side effects of the integration tests on the shared local DB.
  - The 11 s refresh-reuse sleep.

**Earlier sessions:** round-1 reviewer findings are in `phase-3-security-review-2026-12-07.md` §2–§9.

## 8. Remaining risks

1. **Release blockers** (see `docs/setup/release-requirements.md`):
   - R1 Apple revocation (H4)
   - R2 RevenueCat deletion
   - R3 group invites (M6)
   - R4 ownership transfer
   - R5 independent bank-linking authorization in the external backend
2. **Not tested end to end:**
   - Apple/Google sign-up through the hook, and the identity trigger with real GoTrue linking (no provider locally). Verify on staging.
3. **Lost anonymous account:** "Start syncing as a new account" leaves the old server copy orphaned, and Plus bought on the old anonymous id does not carry over.
4. **Recovery merge semantics:** after signing back in, items edited while signed out that also exist on the server follow the merge rule: the server copy wins for the same id. New items are kept.
5. **Remaining client race:** binding covers finance and study, the replace-style writes. Other modules upsert under the current session. A stalled upsert from A that lands in B is refused for ids A owns, and otherwise only adds items, which the merge adds anyway.
6. **Exposed `.env` in Git history (public repo).** See §10.
7. **Configuration and token risks:**
   - Google nonce check skipped.
   - Access JWTs stay valid for up to 1 h after remediation.
   - `config.toml` is local-only (never `config push`).
8. **Open findings outside this scope:**
   - M7: no build-env/project guard.
   - M8: post-delete navigation.
   - M9: VoiceOver error announcements.
   - M14: bank row copy.
   - Plain AsyncStorage finance cache.
   - Duplicate payload ids.

## 9. Outstanding founder decisions

| # | Decision |
|---|---|
| D1 | Approve this remediation for commit (breakdown in §11). **Approved 2026-12-21** |
| D2 | Before pushing to staging, check whether hosted email confirmation was ever off. If so, decide whether to delete, rather than neutralize, password accounts created during that time |
| D3 | Approve ADR 0006: revoke the exposed publishable key during staging preparation, adopt the new API keys, no history rewrite |
| D4 | ADR 0005: rate limits now, Turnstile through a WebView at launch (needs a domain and `react-native-webview`), App Attest / Play Integrity later |
| D5 | Adding Apple/Google to an existing saved account: currently refused. Allow later with re-authentication? |
| D6 | Lost anonymous account: is "start a new account" acceptable, or should a support-assisted recovery exist? |
| D7 | Release requirements R1–R5 (owners and order) |
| D8 | Approve the hosted steps when the time comes: backup, `db push` (before the webhook), enabling the hook, deploying `delete-account` |

## 10. Readiness

**Repository hygiene and exposure check.** No secret values were displayed.
- **Tracked files:** only `mobile/.env.example`. It holds local or placeholder values only (local demo URL and key, empty ids).
- **History (all refs):**
  - **`mobile/.env` was committed** in `4e4c676` (2026-05-18) and removed in `04cbb2a`.
  - The commit is on `origin/main`, and **the repository is public**.
  - It held four public `EXPO_PUBLIC_*` variables:
    - the Bully Alpha Supabase URL;
    - the API key. *Corrected 2026-12-21:* it is a new-style `sb_publishable_` key, so it can be revoked on its own (ADR 0006);
    - a `pk_test_` Stripe *publishable* key (11 characters, so likely a stub);
    - a placeholder project id.
  - **No service-role key, secret key or private key.**
  - **Risk:** low. These values are meant to ship in the app. The URL and key let anyone use the public API of Bully Alpha, which is paused, so RLS is the control.
  - **Recommendation (D3):** rotate the Bully Alpha anon/publishable key when Alpha is restored. Rewriting history is optional, since the values are public by design. Ignore rules alone would not fix a real secret.
- **Pattern scan of the whole history:** 0 hits. Patterns: `sk_live`/`sk_test`, `sb_secret_`, private-key blocks, AWS, Google API, GitHub, Slack, service-role assignments, RevenueCat keys. No JWTs anywhere in history.
- **Local Supabase demo keys** appear in test files. They are the CLI's well-known local defaults (`iss: supabase-demo`), not secrets, and the tests refuse to run against anything but `127.0.0.1:55321`.
- **Ignored correctly:** `mobile/.env`, `supabase/signing_keys.json`, `mobile/ios`, `mobile/android`.

**PR stack.** PR #1 (`chore/phase-1-foundation` → `main`) ← PR #2 (`feat/phase-2-auth-security`) ← PR #3 (`docs/supabase-architecture-adrs`, head `a8a1ad6`, open). This branch sits at `a8a1ad6`, so it stacks correctly on PR #3. It has no upstream and nothing is pushed.

| Stage | Readiness |
|---|---|
| **Commit** | **Ready, pending founder approval (D1).** All suites green; no secrets staged |
| **Staging** | **Not yet.** Needs D2, D8 (backup, ordered push before the webhook, hook enablement), a staging check of Apple/Google sign-up through the hook (§8.2), and custom SMTP for real email codes |
| **Production** | **Not ready.** R1–R5, CAPTCHA and rate limits (D4), and the open M6–M9 items |

## 11. Recommended commit breakdown

This applies after approval, on `feat/phase-3-accounts`, as one PR stacked on PR #3.

1. `chore: ignore credentials, signing keys and native folders; Jest baseline and test helpers`: `.gitignore`, `mobile/.gitignore`, `jest.config.js`, `jest/`, `tsconfig.json`, `package*.json`.
2. `feat(db): Phase 3 accounts schema, cleanup, sign-up hook`: migrations `20261202115900` and `202612061*`, `config.toml`, `templates/`, `fixtures/`.
3. `fix(db): guarded sync RPCs, per-user sync lock, category ownership`: `20261207120000` and pgTAP 03, 04, 06 and 08.
4. `fix(auth): fail-closed hook, no passwords, no hidden identity links, legacy remediation, Plus revocation`: `20261207130000`, pgTAP 09, integration tests.
5. `feat(auth): encrypted session storage, account upgrade/sign-in, account deletion`: `secureSessionStorage`, `session`, `accountUpgrade`, `authResult`, `accountService`, `delete-account`, `app/account/`, `features/account/`, `profile.tsx`.
6. `fix(sync): request fence, user-bound writes, recovery without new accounts, merge gating`: `requestFence`, `remoteReady`, `seedMarkers`, `initialSeed`, storage modules, data services, and Jest `sync/__tests__`.
7. `fix(auth): lazy Google Sign-In and iOS build gate`: `nativeIdTokens`, `app.config.ts`, `app.json`, `eas.json`, `nativeIdTokens.test.ts`.
8. `docs: ADR 0005 Turnstile, release requirements, setup, verification reports, CLAUDE.md`.

**Commits 5 and 6 depend on each other** (`session` ↔ `seedMarkers`). Squash them if each commit must typecheck on its own.

## 12. Documentation updated

**Added 2026-12-21, after approval:**
- `docs/setup/phase-3-migration-runbook.md` and `supabase/runbooks/phase3_preflight.sql`: preflight, backup and recovery, rehearsed on the local stack.
- `docs/adr/0006-supabase-publishable-and-secret-keys.md` (Proposed): the key exposure and the move to the new API keys.
- All suites re-run on the committed code (`458eb40`), with the same results as §6.

**Original remediation:**

- `docs/adr/0005-auth-bot-protection-turnstile.md` (new; Proposed). Turnstile has no native SDK; it is WebView only per Cloudflare's docs, checked 2026-12-07. Compared with hCaptcha, rate limits, and App Attest / Play Integrity.
- `docs/adr/README.md`: index row for 0005.
- `docs/setup/release-requirements.md` (new): R1–R5.
- `docs/setup/phase-3-accounts.md`:
  - backup step;
  - full migration list;
  - remediation and one-shot revocation notes;
  - push before the webhook;
  - `--include-all` note;
  - never `config push`;
  - `secure_password_change`;
  - linking and `generateLink` limits;
  - recovery behaviour;
  - Google gating.
- `CLAUDE.md`: test commands, known gaps, a pointer to the release requirements.
- `docs/verification/phase-3-security-review-2026-12-07.md` (round 1) and this report.
