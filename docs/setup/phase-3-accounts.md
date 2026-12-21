# Phase 3 setup: permanent accounts, secure sessions, account deletion

The code ships in `feat/phase-3-accounts`. Until the setup below is done:
- Anonymous use keeps working.
- The upgrade buttons report "not available".

Every hosted step needs the founder's approval (ADR 0002).

## 1. Local Supabase (free; do this first)

`supabase/config.toml` is checked in. It turns on:
- anonymous sign-ins
- manual identity linking
- 6-digit email codes that expire after 10 minutes, with at most one send per address per minute
- Apple native sign-in for the three bundle ids

Google sign-in is off until its client ids exist.

1. Start Docker Desktop. Bully's local stack uses ports **553xx** (API 55321, DB 55322, Mailpit 55324), so it can run next to another local Supabase project on the default 543xx ports.
2. Run these from the repo root:
   ```
   npx supabase@2 start
   npx supabase@2 db reset
   ```
   `db reset` applies every migration in order. It is the test for `20261206120000_phase3_accounts.sql`.
3. Point `mobile/.env` at the local API URL and anon key that `supabase start` prints. To reach your computer from a phone, use its LAN IP address instead of 127.0.0.1.
4. Local emails (codes) appear in Mailpit at http://127.0.0.1:55324.

## 2. App identity and builds

`mobile/app.config.ts` sets the app's id from `APP_ENV`:

| APP_ENV | App name | Bundle id / package |
|---|---|---|
| development | Bully Dev | `app.bully.mobile.dev` |
| preview | Bully Preview | `app.bully.mobile.preview` |
| production | Bully | `app.bully.mobile` |

`mobile/eas.json` has a build profile for each.

Apple sign-in, Google sign-in and purchases all need a development build:
- `npx expo run:ios` or `npx expo run:android`
- or `eas build --profile development`

## 3. Apple (Sign in with Apple)

1. In the Apple Developer portal, turn on the *Sign in with Apple* capability for each App ID.
2. Supabase Auth → Providers → Apple: enable it and list the bundle ids under Client IDs. Native sign-in needs nothing else.
3. Revoking Apple tokens when an account is deleted is still a to-do; the secrets it will need are listed in `supabase/functions/delete-account/index.ts`. Apple's review asks for this, so finish it before submitting to the App Store.

## 4. Google

1. In Google Cloud, create three OAuth clients: **Web**, **iOS** (per bundle id) and **Android** (per package plus the SHA-1 of the signing key).
2. Put these values in `mobile/.env` (or in EAS environment variables):
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`: the reversed iOS client id
3. Supabase Auth → Providers → Google:
   - enable it
   - add the web, iOS and Android client ids as authorized client IDs
   - turn on *Skip nonce check*, which native Google sign-in requires
4. For local testing, set `enabled = true` under `[auth.external.google]` in `config.toml` and export `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_IDS`.

## 5. Email codes (OTP)

- **Custom SMTP is required for real users.** Supabase's built-in sender only mails team members and is heavily rate-limited. Choose a provider (decision pending) and set it under Auth → SMTP.
- **Email templates.** *Change email address* (used for upgrades) and *Magic link* (used for sign-in) must include `{{ .Token }}`. The default templates only send a link, so the app's code screen can't work with them (confirmed in local testing). Copy `supabase/templates/email_change.html` and `magic_link.html` into the dashboard.

## 6. Hosted Auth settings (staging, then production)

Match `config.toml`:
- anonymous sign-ins: on
- manual linking: on
- OTP length 6, expiry 600 seconds
- **email confirmation: on.** Confirms that a new address belongs to the user. It does NOT block pre-account takeover on its own; the before-user-created hook (§7) does.
- **secure password change: on.** Matches `config.toml`. The password trigger (migration `20261207130000`) refuses every password change anyway.

Never run `supabase config push` against a hosted project without reviewing the diff. It overwrites dashboard Auth settings with `config.toml`, and that file holds local-only values such as `site_url`.

Before public launch, also do the CAPTCHA and rate-limit work. See ADR 0003 §5 and ADR 0005 (Turnstile evaluation; not integrated yet).

## 7. Database and functions (hosted; ask first)

0. **Follow `docs/setup/phase-3-migration-runbook.md`**: preflight checks, a backup that has been test-restored, and recovery steps.
   - `20261207130000` deletes some users and clears passwords.
   - `20261206140000` and `20261207130000` revoke Plus grants.
   - Neither can be undone without the backup.
1. Push all pending migrations in order (`supabase db push`). Phase 2 and 3 together:
   - `20261202115900_backfill_missing_profiles` (must run before Phase 2)
   - `20261202120000_phase2_security_and_sync`
   - `20261202130000_phase2_review_fixes`
   - `20261206120000_phase3_accounts`
   - `20261206130000_phase3_cleanup_activity`
   - `20261206140000_phase3_revoke_untrusted_plus`
   - `20261206150000_phase3_signup_hook`
   - `20261206160000_profiles_no_email_usernames`
   - `20261207120000_guarded_sync_rpcs`:
     - replaces the 3-argument `sync_finance_state`; app builds from before this change can no longer sync finance and must be updated together;
     - one sync per user at a time;
     - rows may only reference their own or built-in categories (existing cross-account references are cleared).
   - `20261207130000_auth_hardening`:
     - fail-closed sign-up hook;
     - passwords disabled at the database;
     - **one-time remediation:** deletes never-used, unconfirmed password users and clears every other password, revoking those users' sessions;
     - **revokes every existing Plus grant** (one-shot: later calls do nothing);
     - Apple/Google can no longer be *added* to an account that already has a sign-in method (no hidden second login);
     - everything changed is listed in `public.security_remediation_log` (owner-only). Read it with the SQL editor after the push.

   Notes:
   - Run this push **before** the RevenueCat webhook is deployed. The Plus revocation cannot tell a genuine webhook grant from a forged one, so it would revoke genuine grants. If the webhook was already live, resync every subscriber from RevenueCat right after the push.
   - The remediation runs inside the migration. Both functions are callable afterwards only by `postgres` (not even `service_role`).
   - Supabase applies migrations whose timestamps are older than the last applied one only with `--include-all`. If staging already has a later migration, check `supabase migration list` first.

   Then enable the hook: Auth → Hooks → *Before User Created* → Postgres function `public.hook_before_user_created`. Without it, someone can register a victim's email with a password before the victim does, and that password keeps working on the victim's account.
2. Deploy the delete function:
   ```
   supabase functions deploy delete-account
   ```
   JWT verification stays on.

## What changed for users

- **Profile → Account** opens "Save your account":
  - Continue with Apple (iOS only), Google, or email.
  - The same screen has "Already have an account? Sign in" and "Delete account".
- **Upgrading keeps the same account.** Data and Plus carry over.
- **Signing in to an existing account** keeps that account's data and adds only what's new on this phone.
  - If the app is interrupted part-way through, it finishes the merge on the next launch and never overwrites that account's data.
- **Sign-in sessions are now encrypted on the phone.** The existing session is moved over on first launch, so nobody is signed out.
- **Bank accounts and bank-synced transactions** need a permanent account, and only the server can write them.

## Known limits (from the Phase 3 security review)

Unresolved release blockers are tracked in `docs/setup/release-requirements.md`: Apple revocation, RevenueCat deletion, group invites, ownership transfer and bank-linking authorization.

- **A lost or unreadable session no longer starts a new account.**
  - If the phone was already synced for an account, the app stays local-only. Profile shows "Sign in to sync again".
  - Signing in merges the phone's data into the account.
  - An *anonymous* account whose session is lost can't be signed back into (it has no email, Apple or Google). The account screen offers "Start syncing as a new account", an explicit choice that backs the phone's data up to a new account. The old account's server copy and its Plus are not carried over.
- **Adding Apple or Google to a saved account is refused**, including GoTrue's automatic linking by matching email. A user who saved with email signs in with an email code. Allowing extra sign-in methods later needs re-authentication (product decision).
- **Admin `generateLink`/invite for a new email is refused by the sign-up hook** (403). Create such users with the Admin API `createUser`.
- **Google sign-in** is offered only when the build contains the native module, and on iOS only when the URL scheme was configured at build time. Expo Go and unconfigured builds show "not available" instead of crashing.

- **Switching between two saved accounts on one phone is blocked.** There's no sign-out flow yet, and merging one saved account's data into another would mix two people's data. Only an anonymous user can sign in to an existing account.
- **Deleting an account that owns a group with other members is refused.** Deleting the owner would cascade and delete the other members' posts. Ownership transfer needs a product decision.
- **Apple token revocation on delete** and **RevenueCat subscriber deletion** are to-dos in `delete-account` (R1, R2).
- **Google ID tokens are accepted without a nonce** ("skip nonce check"). That is standard for native Google sign-in, but a leaked token can be replayed for about an hour.
- **Finance data is cached in plain AsyncStorage.** Only the session is encrypted.
- **The bank-connect UI is not yet gated on a permanent account in the app.** The server is gated. The external Plaid backend (not in this repo) must check `is_anonymous` too.
- **Local test suites:** see `docs/verification/phase-3-local-testing-2026-12-06.md` for how to run them.
