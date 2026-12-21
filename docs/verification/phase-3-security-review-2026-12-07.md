# Phase 3: independent security and architecture review (2026-12-07)

**Scope:** the uncommitted Phase 3 work on `feat/phase-3-accounts`, on top of PR #3 head `a8a1ad6`.

**Method:** four reviewers worked independently in read-only mode. They read the code and tests directly and did not rely on `phase-3-local-testing-2026-12-06.md`.
1. Auth and security
2. Data integrity
3. Mobile and regression
4. Infrastructure and deployment

The local stack was down while they worked, so the suites were re-run afterwards on a freshly reset local DB (see §6). The coordinator spot-checked the High findings against the code. "Confirmed" means the code path was read and holds. "Unconfirmed" means it depends on runtime behaviour nobody reproduced.

No source files were changed during the review. Nothing was committed, pushed, deployed, or sent to any remote Supabase project. **Fixes made after the review, with founder approval, are in §9.**

---

## 1. Summary

| | Count |
|---|---|
| Critical | 0 |
| High | 5 |
| Medium | 14 |
| Low / Info | ~25 (grouped) |
| Blocks commit | 4 (all small: ignore rules, docs, test-helper location) |

**Verdict:**
- **Commit:** yes, after the four small commit blockers in §4.
- **Staging:** not yet. Account merge has three data-loss paths (H1, H2, M1) that must be fixed first. They are Phase 3 bugs, not new features.
- **Production:** not ready.

---

## 2. Findings by severity

The Source column shows which reviewer raised each finding: R1 auth, R2 data, R3 mobile, R4 infra. Findings two reviewers found independently are merged.

### High

| ID | Finding | Evidence | Scenario | Blocks | Fix |
|---|---|---|---|---|---|
| **H1** | A finance write already in flight when the account switches can wipe the target account's manual finance data. Confirmed. *(R2-F1, R1-4)* | `mobile/src/features/finance/services/financeStorage.ts:134-145`; `mobile/src/services/data/financeService.ts:167-237`; delete step at `supabase/migrations/20261206120000_phase3_accounts.sql:166-171`; the switch lock covers only seeds (`initialSeed.ts:117-140`) | An anonymous user A starts a finance sync on a slow network, then signs in to existing account B. The RPC runs with B's JWT and A's payload. A's ids are skipped, and **every manual transaction, subscription and custom category of B's not in the payload is deleted**. The merge then reads B's now-empty state. | Staging | Add `p_expected_user` to `sync_finance_state` and raise if it differs from `auth.uid()`. Also block or drain storage writes during `beginAccountSwitch`. |
| **H2** | If the session is lost, previously synced local data goes through a plain seed whose rows are all silently skipped. Finance history then disappears from the device. Confirmed (code); supabase-js behaviour inferred. *(R2-F2, R1-5, R3-I1)* | `mobile/src/services/supabase/secureSessionStorage.ts:39-53,95-102` (key errors return null; a missing key is silently regenerated; AES-CTR has no MAC, so a wrong key decrypts to garbage); `session.ts:37`; RPC `on conflict … where user_id = uid` skips foreign ids (`…phase3_accounts.sql:117-119,158-159`) | The keychain fails, or an Android backup is restored, or the key is regenerated. A new anonymous user C is created. A's finance rows are pushed under C and all skipped, yet the seed reports success. The next remote-first read replaces local with C's empty state. `study_content` instead hits 23505 on every attempt. | Staging | Make the RPC raise on ids owned by another user, and give local-only items fresh ids on every seed. Separate "key/decrypt failed" from "no session". Use AES-GCM or add an HMAC, and never overwrite an existing key slot. |
| **H3** | Pre-account takeover is still open for accounts created **before** the hook. Unconfirmed against hosted data. *(R1-1)* | The hook only affects new creations (`20261206150000_phase3_signup_hook.sql:14-41`). No migration clears `encrypted_password` or removes unconfirmed email users. | Before the hook, an attacker registers `victim@x` with a password. The victim's upgrade gets `email_exists`, and the app's own conflict flow (`accountUpgrade.ts:163-203`) sends them to sign in. The OTP confirms the attacker's row, and the attacker's password still works. | Staging (if Alpha has users) / Prod | Add a new migration: set `encrypted_password = ''` for all users (the app has no password login) and delete unconfirmed, identity-less email users. Check the Alpha user list first. |
| **H4** | Sign in with Apple is not revoked when an account is deleted. *(R1-6, R3-H1)* | `supabase/functions/delete-account/index.ts:15-27,70-74` (TODO); `mobile/src/features/account/components/DeleteAccountSection.tsx:17-27` never obtains a fresh `authorizationCode` | The app stays authorized under the user's Apple ID after deletion. App Review guideline 5.1.1(v) can reject the app for this. | Prod | For Apple-linked users, re-authenticate on the client and send `authorizationCode`; the function revokes it with Apple. |
| **H5** | Google can be offered on iOS when the native plugin isn't built in, causing a native crash. *(R3-H2)* | `mobile/app.config.ts:37-44` gates the plugin on `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`. `mobile/src/services/auth/nativeIdTokens.ts:79-90` gates the button on `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. | A build with the client id but no URL scheme shows "Continue with Google". GoogleSignIn then raises an NSException. | Prod | Derive the scheme from the client id in `app.config`, expose `extra.googleSignInNative`, and gate the button on that flag. |

### Medium

| ID | Finding | Evidence | Blocks | Fix |
|---|---|---|---|---|
| **M1** | A kill window during the merge handoff: the switch marker is deleted *before* the merge-pending key is written. Confirmed. *(R2-F3)* | `mobile/src/services/sync/initialSeed.ts:148-158` | Staging | Write the merge-pending key first, then remove the marker. If the app dies in between, the next launch does a full replace and deletes B's finance and study data. |
| M2 | Study content is pushed as delete-all then insert, which is not atomic. Merge now pushes the other account's data through this path. *(R2-F4)* | `mobile/src/services/data/studentService.ts:172-195` | Staging | Add a `sync_study_content` RPC, as `.claude/rules/supabase.md` asks. |
| M3 | The legacy Plus revocation trusts `source` / `provider`, which clients could write before Phase 2. Confirmed. *(R1-3)* | `20261206140000_phase3_revoke_untrusted_plus.sql:7-19`; `20260417_foundation_lock.sql:495,559`; `plusService.ts:51-56` (null expiry counts as live) | Staging | Deactivate every legacy plus row not written by the webhook, then re-sync from RevenueCat. |
| M4 | A password can be added as a hidden login: `secure_password_change = false` and password sign-in remain enabled. Confirmed. *(R1-7)* | `supabase/config.toml:229` | Staging | Set `secure_password_change = true`, or disable password sign-in on the server. Document the hosted setting. |
| M5 | The hook's "empty IP means Admin API" exception can fail open, because it depends on a field GoTrue may omit or rename. *(R1-2, R4-F9)* | `20261206150000_phase3_signup_hook.sql:30-33` | Staging | Allow only anonymous, Apple, Google, and a marker only the service role can set. Add pgTAP cases that call the hook directly. |
| M6 | Anyone who knows a group id can block an owner from deleting their account (self-join, then 409). There is also a race between the check and the delete. *(R1-8)* | `delete-account/index.ts:79-101`; `20261202120000_phase2_security_and_sync.sql:126-128` | Prod | Invite-only joins plus an atomic check-and-delete function. See §5. |
| M7 | Nothing stops a build variant from pointing at the wrong Supabase project. *(R3-M1)* | `mobile/app.config.ts:20-66`; `services/supabase/client.ts:8-11` | Prod | In `app.config`, throw on production with a localhost or staging URL, and on non-production with the production URL. |
| M8 | After deletion, `router.replace('/onboarding')` leaves the tabs underneath, still holding the deleted account's in-memory data. *(R3-M3)* | `DeleteAccountSection.tsx:26` vs `profile.tsx:1305-1306` | Prod | `dismissAll()` then `replace('/')`, plus a confirmation. |
| M9 | Errors are not announced on iOS VoiceOver; `accessibilityLiveRegion` works only on Android. *(R3-M4)* | `features/account/components/FormMessage.tsx:13` | Prod | Call `AccessibilityInfo.announceForAccessibility` when the error appears. |
| M10 | The account screen crashes in Expo Go: google-signin is imported eagerly and uses `getEnforcing`. *(R3-M2)* | `nativeIdTokens.ts:6-11` | Neither (developer experience) | Lazy-require it behind `TurboModuleRegistry.get`. Document `--go` in CLAUDE.md. |
| M11 | `20261202115900_backfill…` sorts before the already-committed `20261202120000`. *(R4-F3, R2-F10, R1-17)* | `supabase/migrations/` | Prod procedure | Before pushing, run `supabase migration list` on Alpha (with approval). Use `--include-all` if Phase 2 is already applied (the backfill is idempotent). |
| M12 | Two migrations change data irreversibly, and the push runbook has no backup step. *(R4-F4)* | `…140000_…:7-19`, `…160000_…:30-37`; `docs/setup/phase-3-accounts.md` §7 | Prod procedure | Add `supabase db dump --data-only` before `db push`. |
| M13 | `config.toml` holds local-only values (`site_url` 127.0.0.1, Google disabled, `email_sent = 2`, no CAPTCHA or SMTP). `supabase config push` would overwrite the hosted Auth settings with them. *(R4-F5)* | `supabase/config.toml` | Prod procedure | Add "never `config push`; set hosted Auth in the dashboard" to the setup doc and the top of `config.toml`. |
| M14 | Using "Repeat expense" on a bank row creates a `sourceType: 'bank'` copy that is never uploaded and then disappears. This stays hidden until Plaid ships. *(R2-F5)* | `FinanceTrainerSection.tsx:193`; `financeService.ts:183` | Prod (with Plaid) | Force `'manual'` on repeat, and make bank rows read-only. |

### Low / Info (grouped)

- **Auth (R1):**
  - Google has no nonce (`config.toml:440`).
  - Delete-account has no recent-auth check (`delete-account/index.ts:54-68`).
  - A plaintext session copy is left if `removeItem` fails after migration (`secureSessionStorage.ts:78-98`).
  - Web stores the session in plain localStorage.
  - Email enumeration (`authResult.ts:410-412`).
  - **No CAPTCHA** (`config.toml:215-218`; required by ADR 0003; blocks prod).
  - The setup doc wrongly says email confirmation blocks pre-account takeover (`phase-3-accounts.md:75`).
- **Data (R2):**
  - `budget.categoryCaps` keys are not remapped (`financeStorage.ts:215-280`).
  - Merge duplicates and undercounts: duplicate custom categories by slug, and the max-per-day study count.
  - If `deactivatePlus` throws, delete-account skips the local cleanup. RevenueCat is never logged out (`deleteAccount.ts:29-35`).
  - A leftover switch marker after a cancelled sign-in.
- **Mobile (R3):**
  - No in-flight guard against double submit (`useEmailCodeFlow.ts:42-75`, `useProviderAuth.ts:27-31`).
  - The busy spinner can get stuck (`canSwitchAccount()` is outside the try, `accountUpgrade.ts:165,184,210`).
  - Sign-in mode keeps showing the methods after success (`app/account/index.tsx:30`).
  - The delete section shows without a session (`index.tsx:91`).
  - A deep link to `account/email?mode=upgrade` works for saved users (`email.tsx:19-24`).
  - A11y gaps: unlabeled busy states; 36pt `sm` buttons; the Profile row is labeled only with the email; no reason shown when Send is disabled.
  - The slug changed from `mobile` to `bully`, so EAS `projectId` is needed.
  - The iOS Google `aud` must list both client ids.
- **Infra (R4):**
  - The setup doc is missing hosted settings: `enable_signup` must stay on, `double_confirm_changes`, rate limits, and a per-environment table of Apple and Google client ids (prod should accept only `app.bully.mobile`).
  - Tests stay off PlugdIN only because ports are hard-coded; assert port 55321 in setup.
  - Lockfile churn: about 176 packages, `xcode` 3 → 4.
  - `aes-js` is unmaintained.
  - No CI, and `main` is unprotected.
  - No `.gitattributes` (CRLF).

---

## 3. The eight bugs fixed earlier

| # | Bug | Status | Notes |
|---|---|---|---|
| 1 | Orphan profile aborted the Phase 2 migration | **Verified (code + earlier manual run)** | No automated test. Ordering caveat in M11. |
| 2 | Merge data loss from global id collision | **Partial** | Fixed on the merge path (`financeStorage.ts:259-280`, `studyContentStorage.ts:100-107`). **Not fixed on the plain-seed path (H2).** The category-remap assertion never runs: `accountMerge.test.ts:227-230` is guarded by an `if` the fixture never satisfies. |
| 3 | Pre-account takeover | **Partial** | New email or password sign-ups are blocked (integration test passes). Existing accounts (H3) and the IP exception (M5) are open. The hook has no pgTAP test. |
| 4 | Untrusted legacy Plus grants | **Partial** | Trusts client-writable `source` / `provider` (M3). No test; the fixture never forges `'revenuecat'`. |
| 5 | Email-derived usernames | **Verified (code)** | No pgTAP test of the trigger or the backfill. |
| 6 | Templates without an OTP code | **Verified** | Both templates contain `{{ .Token }}`. |
| 7 | `.gitignore` excluded the templates | **Verified** | The `.gitignore:33` exception applies. The files are untracked and must be added. |
| 8 | Fixture inside `tests/` | **Verified** | Now in `supabase/fixtures/`. |

---

## 4. What blocks a commit vs what blocks release

**Blocks commit.** Each is small and needs founder approval to edit:
1. Add credential and native-key patterns to the root `.gitignore`: `*.p8`, `*.p12`, `*.mobileprovision`, `google-services.json`, `GoogleService-Info.plist`, `credentials.json`, `supabase/signing_keys.json`. The repo is **public** and the Apple `.p8` is the next artifact we will need (R4-F1).
2. Add `/ios` and `/android` to `mobile/.gitignore`, because the workflow is now continuous native generation (R4-F2).
3. Doc fixes: Mailpit is `55324`, not `54324` (`phase-3-accounts.md:27`); email confirmation does not block takeover (`:75`).
4. Move `mobile/src/testing/localStack.ts`, which holds the public demo service-role JWT, out of `mobile/src` into `mobile/jest/`. It is not in the bundle (export checked), but it breaks the CLAUDE.md rule and will trip secret scanners.

**Blocks staging** (Bully Alpha with testers): H1, H2, M1, M2 (data loss); H3 (check Alpha users first); M3, M4, M5; the runbook items M11–M13.

**Blocks production:** everything above, plus:
- H4, H5, M6–M10, M14
- CAPTCHA (Turnstile is proposed), custom SMTP, RevenueCat deletion and logout
- CI and protection on `main`
- the device checklist (§7)
- the accessibility items

---

## 5. Proposed launch requirements (for founder decision)

These are documented here as proposals. None is implemented in Phase 3.

| Requirement | Addresses |
|---|---|
| Revocable, expiring group invitations (replacing open self-join) | M6 (deletion blocking), open group joins |
| Group owners can remove members | M6 |
| Ownership transfer before deleting an account that owns a group with other members | Replaces today's 409 refusal |
| Delete the group when no other members remain | Matches today's cascade for solo owners. Make it explicit and tested. |
| Revoke Apple authentication during account deletion | H4 |
| Secure RevenueCat customer deletion and subscription lifecycle handling (logout, refunds, expiry) | delete-account TODO, R2-F8 |
| Evaluate Cloudflare Turnstile for bot protection (anonymous sign-in and OTP) | ADR 0003 §5, R1 Low |
| Enforce permanent accounts inside the bank-linking backend itself (`is_anonymous` check in the Plaid service) | The external backend is not in this repo, so it cannot be verified here |

Turnstile would be a third-party service, so it needs an ADR row per ADR 0001.

---

## 6. Test results (re-run 2026-12-07, local stack only, freshly reset DB)

| Suite | Result |
|---|---|
| pgTAP (`supabase/tests/0*.test.sql`) | **566 / 566 pass** (7 files) |
| Jest (`npm test -- --runInBand`) | **25 / 25 pass** (6 suites) |
| Auth and Edge Function integration (`node --test`) | **17 / 17 pass** |
| `npm run verify` | 0 errors, 17 warnings (all predating Phase 3, in untouched files) |
| `expo export --platform android` | OK, 7.31 MB; no test helpers or service-role key in the bundle |
| `npx expo install --check` | New dependencies match SDK 54. 9 older packages are a patch behind (not caused by Phase 3). |
| Secrets scan (70 changed or untracked files) | No real secrets. Only the public Supabase CLI demo keys appear, in tests. |
| PlugdIN isolation | Clean. Project refs appear only in ADR 0002. No 5432x usage. `.mcp.json` is read-only and scoped to Bully Alpha. |

Passing suites do not cover the findings above. **Missing coverage:**
- **H1:** a storage write racing `withAccountSwitch`.
- **H2:** session loss followed by a plain seed of previously synced data; a missing or regenerated keychain key.
- **M1:** the kill window.
- Interrupted pushes: finance succeeds and a later push fails; study delete succeeds and the insert fails.
- The category remap (a fixture gap). "Second merge is a no-op" (`accountMerge.test.ts:181-191`) is vacuous, because `seed()` returns early.
- **pgTAP:**
  - the hook function and its grants
  - the Plus revocation, including forged `'revenuecat'` rows
  - the username migration
  - the backfill
  - "no user has a password"
- **Integration:**
  - `linkIdentity` when the email belongs to another user
  - conflict, then sign in, against an existing unconfirmed user
  - `updateUser({ password })`
  - delete-account with a stale token
  - delete-account's join race
- **Jest:** delete-account local cleanup.

---

## 7. Checks that need a physical device or dev client

1. **Apple Sign-In:**
   - Upgrade keeps the same user id.
   - Cancelling the sheet is silent.
   - Conflict, then sign in.
   - Hide My Email relay addresses.
   - Second sign-in returns no email.
   - All three bundle ids are accepted.
   - iPad.
2. **Google Sign-In:**
   - Android SHA-1 for each package, including Play App Signing.
   - Play Services missing.
   - iOS URL scheme (H5).
   - Cancel and double tap.
3. **Email OTP:**
   - iOS code autofill.
   - Wrong or expired code; resending within 60 s.
   - Switching to the mail app during the seed.
4. **SecureStore:**
   - Migration of an existing Phase 2 session.
   - Refresh while the phone is locked (`AFTER_FIRST_UNLOCK`).
   - iOS reinstall; iCloud restore to a second device.
   - Android auto-backup restore (H2).
   - Changing the lock screen.
5. **Merge:**
   - Kill the app mid-merge (M1).
   - Go offline right after sign-in.
   - RevenueCat `logIn` after the switch.
6. **Delete:**
   - Offline.
   - Group owner.
   - Back gesture after delete (M8).
   - Apple revocation (H4).
   - RevenueCat.
7. **Builds:**
   - Deep links for each variant installed side by side.
   - An EAS build for each profile, checking the inlined Supabase URL (M7).
   - A dev client against local Supabase over the LAN.
   - Expo Go (M10).
8. **Accessibility:**
   - VoiceOver and TalkBack through the whole flow (M9).
   - Largest Dynamic Type.
   - Contrast in light and dark modes.

---

## 8. Readiness and PR recommendation

- **Commit / draft PR:** ready once the four commit blockers in §4 are done.
  - Open Phase 3 as a **draft** PR stacked on PR #3 (`docs/supabase-architecture-adrs`). That base is correct, because both edit `CLAUDE.md`.
  - The local branch is at PR #3's head (`a8a1ad6`).
  - Split the work into about 9 commits, in this order: ignore rules and Supabase config → dependencies and test harness → migrations and pgTAP → delete-account function → app identity → secure session → account UI → sync merge → docs.
- **Merging the stack:** use merge commits or rebase-merge, not squash. Squash-merging rewrites history, so every descendant would need `rebase --onto`. `delete_branch_on_merge` is off, so retarget child PRs by hand after each merge.
- **Staging (Bully Alpha):** not ready.
  - First fix H1, H2, M1 and M2, the data-loss paths in Phase 3's own merge feature, plus M3–M5 and H3.
  - Then update the runbook (M11–M13).
  - Then get explicit founder approval to restore Alpha (about $10/month) and push.
  - These fixes stay inside Phase 3; they are not new features.
- **Production:** not ready (§4).

---

## 9. Fixes applied after the review (2026-12-07, founder approved "fix both")

Scope: the four commit blockers and the four staging data-loss findings. Nothing else changed. Nothing was committed, pushed or deployed.

### Commit blockers

| # | Fix |
|---|---|
| 1 | Root `.gitignore`: `*.p8`, `*.p12`, `*.mobileprovision`, `*.keystore`, `*.jks`, `google-services.json`, `GoogleService-Info.plist`, `credentials.json`, `supabase/signing_keys.json`. |
| 2 | `mobile/.gitignore`: `/ios`, `/android` (CNG). |
| 3 | `docs/setup/phase-3-accounts.md`: Mailpit is on 55324; email confirmation does not block takeover (the hook does). |
| 4 | Test helpers moved from `mobile/src/testing/` to `mobile/jest/testing/`, imported as `@test/…` (`jest.config.js` moduleNameMapper, `tsconfig.json` paths). An Android export confirms they are not in the bundle. |

### Data-loss findings

| ID | Fix | Where |
|---|---|---|
| **H1** | **Request fence.** `beginAccountSwitch()` blocks every PostgREST / Edge Function request and waits for the ones in flight. Auth requests still go through. Storage modules treat a blocked request like being offline: they keep local data and mark the module dirty. The fence opens for the switch flow's own merge seed and in `endAccountSwitch()`.<br>**Server guard.** `sync_finance_state` and `sync_study_content` take `p_expected_user` and raise `sync_user_mismatch` when it differs from `auth.uid()`. | `mobile/src/services/supabase/requestFence.ts`, `client.ts` (`global.fetch`), `initialSeed.ts`, `financeService.ts`, migration `20261207120000_guarded_sync_rpcs.sql` |
| **H2** | (a) The server raises `sync_id_conflict` and writes nothing when any payload id belongs to another user, instead of silently skipping it and reporting success.<br>(b) A seed merges whenever the device was last seeded for a different user, or after a conflict. The merge gives local-only items fresh ids.<br>(c) The session plaintext now carries a marker, so a lost or regenerated key reads as "no session" instead of garbage.<br>(d) An unreadable keychain is flagged, and `ensureSession()` never creates a new anonymous user over a session it merely failed to read. | Migration `20261207120000`, `initialSeed.ts`, `remoteReady.ts` (`hasSeededAnotherUser`), `secureSessionStorage.ts` (`v2:` format; older `iv:cipher` still read), `session.ts` |
| **M1** | The merge-pending key is written before the account-switch marker is removed. | `initialSeed.ts` `seed()` |
| **M2** | Study content syncs through one atomic RPC (upsert, then delete the rest) instead of a client-side delete-all-then-insert. | `sync_study_content`, `studentService.ts` |

The old 3-argument `sync_finance_state` is dropped, so the unguarded path cannot be called. App and database must be released together. No released build uses it, since the app is pre-launch.

### New and changed tests

- **pgTAP `04`:**
  - mismatch and missing expected user are refused;
  - foreign transaction and foreign category ids each fail the whole call atomically.
- **pgTAP `08_sync_study_content`:** guard, conflict, atomic replace, idempotency, B untouched.
- **pgTAP `03`/`06`:** grants. A test also confirms the unguarded signature is gone.
- **Jest `syncSafety.test.ts`:**
  - H1: a write held in flight across a switch; its RPC is never sent; B's rows are intact.
  - H2: lost key, so the new anonymous user gets the data and the phone keeps it.
  - H2: keychain unreadable, so no new user is created and the ciphertext is kept.
  - H2: ids owned by another user, so the push falls back to a merge.
  - M1: app killed right after the marker is removed, so the next launch merges.
- **Jest `secureSessionStorage`:** wrong-key detection, keychain-unavailable flag, cleanup of a leftover plain copy.
- **Jest `accountMerge`:** the category-remap assertion now runs, and the "second merge" check does a real second merge pass.
- **Mutation-checked:** reverting the fence, the marker ordering, or both H2 layers makes the corresponding test fail.

### Results after the fixes (fresh `db reset`)

| Suite | Result |
|---|---|
| pgTAP | **588 / 588** (8 files) |
| Jest | **33 / 33** (7 suites) |
| Auth and Edge Function integration | **17 / 17** |
| `npm run verify` | 0 errors, 17 older warnings |
| `expo export --platform android` | OK; no test helpers or demo keys in the bundle |

### Still open before staging

- **H3:** clear old password credentials. First check the Alpha users, which is a hosted read and needs approval.
- **M3:** Plus revocation trusts columns clients could write.
- **M4:** `secure_password_change` is off.
- **M5:** the hook's IP exception.
- **M11–M13:** runbook items (out-of-order migration, backup before push, no `config push`).

Everything in §4 under "production" is also still open.
