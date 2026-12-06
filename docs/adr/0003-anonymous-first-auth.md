# ADR 0003: Anonymous-first auth with permanent upgrade

- **Status:** Accepted. Anonymous sign-in shipped in Phase 2. The rest of this ADR is the Phase 3 scope.
- **Date:** 2026-12-02

## Context

The founder wants users to start with no sign-up, then upgrade to a permanent account without losing progress. The permanent account options are email OTP, Sign in with Apple and Google.

Other requirements:
- Financial features require a permanent account.
- Sessions are stored securely, and accounts can be recovered.
- RLS covers everything, with bot protection and rate limits.

What exists after Phase 2:
- `ensureSession()` calls `signInAnonymously()` on launch.
- Data is stored locally first, behind a seed gate, so a user id that doesn't change keeps all synced data.
- The session is stored in **AsyncStorage**, which is not encrypted.

## Decision

### 1. Upgrade keeps the same user id

The anonymous user is **upgraded in place**, never replaced. Because the user id stays the same, every row keyed by `user_id` and the RevenueCat customer carry over with no data migration.

| Method | Client flow (supabase-js 2.103, already installed) |
|---|---|
| **Email OTP** | 1. `auth.updateUser({ email })` sends a code.<br>2. `auth.verifyOtp({ email, token, type: 'email_change' })` confirms it. |
| **Apple** | 1. `expo-apple-authentication` returns an identity token (with a nonce).<br>2. `auth.linkIdentity({ provider: 'apple', token, nonce })`. |
| **Google** | 1. `@react-native-google-signin/google-signin` returns an ID token.<br>2. `auth.linkIdentity({ provider: 'google', token })`. |

- Linking ID tokens needs **manual identity linking** turned on in Auth settings.
- Both native sign-in libraries need a development build; Expo Go can't use them.
- Apple's App Store rule 4.8 requires Sign in with Apple whenever Google sign-in is offered, which matches the plan.
- **Returning users on a new device** use the same three methods as ordinary sign-in:
  - `signInWithOtp`
  - `signInWithIdToken`

### 2. When the email or Apple/Google account already belongs to someone

If the identity already belongs to another Bully account, linking fails with an identity-exists or email-exists error. The app then:

1. Explains that this sign-in already has a Bully account.
2. Offers to **sign in to the existing account**.

Data that exists only on this anonymous account is not merged automatically. Two options:

- **Option A (recommended):** keep the existing account's server data, and push only the local items the server doesn't have yet. This uses the existing dirty-flag and seed machinery.
- **Option B:** discard the anonymous account's data.

**Needs a founder decision.** The orphaned anonymous user is removed by the cleanup cron job ([ADR 0001](0001-supabase-native-backend.md)).

### 3. A permanent account is required for sensitive financial features

- **The server enforces it, not the UI.** Supabase JWTs include an `is_anonymous` claim.
- Policies and functions that guard bank data check that claim, for example:
  ```sql
  coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false
  ```
- This applies to `bank_accounts`, Plaid-sourced transactions, and the Plaid Edge Functions.
- Bank linking also becomes server-owned (writes only through Edge Functions), which closes the open item "bank_accounts is client-writable".
- **Which features count as "sensitive financial" needs a founder decision.** Recommended: bank linking and bank-synced data only. Manual budgets and expenses keep working anonymously so the app stays frictionless.
- The UI explains the requirement and goes straight to the upgrade flow.

### 4. Session storage and recovery

- **Encrypted session storage.** iOS SecureStore entries are too small for a Supabase session, so the session will use the standard large-secure-store pattern:
  - a random AES key is kept in `expo-secure-store` (Keychain or Keystore)
  - the encrypted session is kept in AsyncStorage
  
  Moving to it re-reads the existing AsyncStorage session once, so no one is signed out.
- **Recovery:**
  - Permanent accounts recover through OTP, Apple or Google on any device.
  - Anonymous accounts can't be recovered by design; their only key is the session on the device.
  - The app prompts the user to save their account at meaningful moments: after a first streak milestone, before buying Plus, before linking a bank, and in Settings.
- **Plus bought while anonymous:** RevenueCat restore works on the same store account. Upgrading before purchase is encouraged but not forced, because Apple doesn't allow requiring an account for IAP unless it's needed for the feature.

### 5. Bot protection and rate limits (all native settings, no new paid service)

- **CAPTCHA:** turn it on in Auth settings for sign-up, anonymous sign-in and OTP. It needs a free hCaptcha or Cloudflare Turnstile key; the app renders the widget in a WebView and passes `captchaToken`.
- **Rate limits:** Auth has per-IP limits for anonymous sign-ins, OTP sends and verifications. Tighten them before launch and record the values in this ADR.
- **Cleanup:** a scheduled job deletes stale anonymous users so bots can't fill the database.

### 6. Account deletion

App Store rule 5.1.1(v) requires in-app account deletion once accounts exist. The plan:

- A `delete-account` Edge Function:
  - verifies the caller's JWT
  - deletes the user with the service role, which cascades to user rows
  - for Apple users, revokes the Apple token
- A matching Settings entry, alongside "Reset local data".

## Consequences

- **New dependencies:**
  - `expo-apple-authentication`
  - `@react-native-google-signin/google-signin`
  - `expo-secure-store`
  - a small AES library plus `react-native-get-random-values`
- **New setup:**
  - a custom SMTP sender
  - an Apple Services ID and key
  - a Google OAuth client per platform
  - a CAPTCHA site key
- RLS for financial tables gains `is_anonymous` checks, added in a new migration.
- Open decisions:
  - which features count as "sensitive financial"
  - the merge policy (Option A or B)
  - how many days before an inactive anonymous account is cleaned up
