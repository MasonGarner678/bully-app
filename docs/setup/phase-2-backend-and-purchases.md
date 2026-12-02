# Phase 2 setup: auth, database, purchases

The code for anonymous sign-in, sync and RevenueCat ships in this branch, but each piece needs one-time setup in a dashboard. Until it's done the app keeps working on local data only.

## 1. Supabase project

The Bully project ("Bully Alpha", ref `xjgzmxgbbwcwadzrnwff`) is **paused**. Restore it in the Supabase dashboard first (free-tier projects pause after inactivity).

1. **Allow anonymous sign-ins:** Authentication → Sign In / Providers → enable *Allow anonymous sign-ins*. Turn on CAPTCHA or rate limits before public launch: anonymous sign-up is unauthenticated by nature.
2. **Apply migrations** (in order), via `supabase db push` with the CLI linked to the project, or by pasting each file into the SQL editor:
   - `supabase/migrations/20260417_foundation_lock.sql` (if the project doesn't have the tables yet)
   - `supabase/migrations/20261202120000_phase2_security_and_sync.sql`
   - `supabase/migrations/20261202130000_phase2_review_fixes.sql`

   If `20261202120000` fails on `group_members_user_id_profiles_fkey`, some group member has no profile row; delete those orphan rows and re-run.
3. **Security advisors:** Advisors → Security. Expect zero RLS errors.
4. **App env:** `mobile/.env` needs `EXPO_PUBLIC_SUPABASE_URL` and the **publishable/anon** key (never the service-role key). See `mobile/.env.example`.

## 2. RevenueCat

1. Create the app(s) in App Store Connect / Google Play Console with subscription products (the March PRD priced Plus at $4.99/month and $39.99/year with a 7-day trial; prices are set in the stores, not in code).
2. In RevenueCat: add the iOS and Android apps, import the products, create an entitlement with identifier **`plus`**, attach both products, and put them in the **current offering** (packages `$rc_monthly`, `$rc_annual`).
3. Copy the **public** SDK keys into `mobile/.env`: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`.
4. Real purchases need a development build (`npx expo run:ios` / `run:android`, or EAS); Expo Go can't buy. That also needs a bundle identifier / package name in `mobile/app.json` (still the template value `mobile`).

## 3. Webhook (RevenueCat → Supabase)

1. Deploy the function:
   ```
   supabase functions deploy revenuecat-webhook --no-verify-jwt
   ```
2. Set secrets:
   ```
   supabase secrets set REVENUECAT_WEBHOOK_AUTH="Bearer <long random string>"
   supabase secrets set REVENUECAT_SECRET_API_KEY="<RevenueCat secret API key>"
   ```
3. In RevenueCat → Integrations → Webhooks: URL `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook`, Authorization header = the same `Bearer <long random string>`. Send a test event; it should return `ok`.

The app logs into RevenueCat with the Supabase user id, so the webhook knows which user to unlock. Plus is granted only by the webhook (it writes `entitlements` with the service role); clients can read but not write that table.

## 4. What still needs product decisions

- **Account linking:** users are anonymous. If they uninstall before attaching an email, the account (and synced data) is unreachable. A "Save your account" email step is the next auth task.
- **Bank sync (Plaid)** and the **AI insight** endpoint still have no server code.

## 5. Known security follow-ups (from the Phase 2 review)

- **Group invites:** anyone who knows a group's id can join it, and owners can't remove members. Replace direct joins with a revocable invite-code RPC and add owner/admin removal.
- **Peer profiles:** group members can read each other's full `profiles` row, and `username` defaults to the email prefix. Expose only `username`/`avatar_uri` through a view, and stop defaulting from email.
- **Server-owned tables still client-writable** (from the foundation migration): `bank_accounts`, `ai_recommendations`, `ai_events`, `notifications`, `streaks`. Lock these down before anything trusts them (Plaid, AI quotas, leaderboards).
- **Self-reported values:** transactions can be labelled `source = 'bank'` by the client, and `group_entries.value` is unbounded.
- **Tokens at rest:** the Supabase session (an anonymous user's only key to their account) is in AsyncStorage; consider a SecureStore adapter.
- **Real Plus enforcement** belongs on the server: any paid feature with server cost must check `public.entitlements`, not the client flag.
- Enable CAPTCHA / rate limits for anonymous sign-ups before public launch.
