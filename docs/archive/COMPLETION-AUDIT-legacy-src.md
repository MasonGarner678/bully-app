# Bully App Alpha — Completion Audit Report

**Audit date:** March 9, 2025  
**Scope:** All features, screens, services, and integrations in the Alpha codebase.

---

## 1. Feature & Screen Status

### Screens

| Screen | Status | Notes |
|--------|--------|--------|
| **LoginScreen** (`src/screens/LoginScreen.tsx`) | **Partially implemented** | UI and sign-in/sign-up work. `loading` prop is **never passed** from `AppNavigator.tsx` (only `onSignIn`, `onSignUp`, `error`), so button never shows loading state and can be double-tapped during auth. |
| **OnboardingScreen** (`src/screens/OnboardingScreen.tsx`) | **Fully working** | Mode selection and `onComplete` → `activateMode` + `fetchModes` work. |
| **DashboardScreen** (`src/screens/DashboardScreen.tsx`) | **Fully working** | Daily insult, mode selector, streak display, Bully+ CTA, Profile. Depends on Supabase + insults table. |
| **StudentModeScreen** (`src/screens/StudentModeScreen.tsx`) | **Partially implemented** | Log study + calendar + streak work. Uses `getStudySessionsByDateRange` (static import). No error handling on `logStudy` failure. |
| **GymModeScreen** (`src/screens/GymModeScreen.tsx`) | **Fully working** | Log workout, calendar, streak, correct API usage. |
| **FinanceModeScreen** (`src/screens/FinanceModeScreen.tsx`) | **Partially implemented** | Log entry and recent list work. **Missing:** `entryDate` is fixed to `todayString()` with no date picker; user cannot log for past dates. |
| **SubscriptionScreen** (`src/screens/SubscriptionScreen.tsx`) | **Stubbed** | UI and pricing display work. "Start 7-day free trial" calls `startSubscriptionFlow()` which always returns `{ success: true }`; no Stripe SDK, no loading state, no error handling. |
| **ProfileScreen** (`src/screens/ProfileScreen.tsx`) | **Partially implemented** | Profile display, insult level, notifications toggle, sign out work. **Missing:** Toggling notifications does not call `scheduleNotifications()` / `cancelAllScheduledNotifications()`; push token is never requested or sent to backend. |

### Features

| Feature | Status | Notes |
|---------|--------|--------|
| **Supabase Auth (email/password)** | **Fully working** | Sign in, sign up, sign out, session persistence via SecureStore. |
| **User profile (public.users)** | **Fully working** | createUser upsert, getUserProfile, updateUserProfile. Depends on trigger or first sign-in creating row. |
| **User modes (user_modes)** | **Fully working** | activateMode, getUserModes. |
| **Study sessions + streak (student)** | **Fully working** | logStudySession, getStudySessionsByDateRange, streakService logic, getStreak/updateStreak. |
| **Workouts + streak (gym)** | **Fully working** | logWorkout, getWorkoutsByDateRange, streakService. |
| **Finance logs** | **Fully working** | logFinanceEntry, getFinanceLogsByDateRange. No streak (by design). |
| **Insult engine** | **Fully working** | getRandomInsult (DB + fallback), getInsult, getMissedTaskInsult, getStreakResetInsult. Requires insults table seeded. |
| **Notifications (Expo)** | **Stubbed** | notificationService and notificationScheduler exist but are **never called** from app (no registration on login, no schedule/cancel when user toggles in Profile). |
| **Stripe subscription** | **Stubbed** | stripeService.startSubscriptionFlow always returns success; no Stripe SDK usage; no webhook; `setSubscriptionStatus` never called. |
| **Navigation** | **Fully working** | AppNavigator flow (auth → onboarding → main), MainTabs, mode screens, Subscription/Profile overlays. |

### Components

| Component | Status | Notes |
|-----------|--------|--------|
| **Button** | **Fully working** | Variants, loading, disabled. |
| **Card** | **Fully working** | |
| **Calendar** | **Fully working** | Month nav, marked dates, selected date. |
| **ModeSelector** | **Fully working** | Uses `gap` (RN 0.71+). |

---

## 2. Missing Integrations

| Integration | Location / Notes |
|-------------|------------------|
| **LoginScreen `loading`** | `AppNavigator.tsx` does not pass `loading` from `useAuth()` to `LoginScreen`. Add `loading={loading}` so the button shows loading and blocks double submit. |
| **Notification scheduling** | `scheduleNotifications()` and `requestNotificationPermissionAndToken()` in `src/utils/notificationScheduler.ts` are never called. Need to: (1) call after login when `user.notifications_enabled` is true, (2) on Profile toggle call `scheduleNotifications(enabled)` and optionally `cancelAllScheduledNotificationsAsync()` when disabling. |
| **Push token to backend** | Push token from `registerForPushNotificationsAsync()` is never stored (e.g. in `users` or a `push_tokens` table) or sent to an Edge Function for server-sent daily insults / reminders. |
| **Stripe SDK** | `@stripe/stripe-react-native` is in package.json but never used. No Payment Sheet or Checkout; `stripeService.startSubscriptionFlow` is a no-op. |
| **Stripe backend** | No Supabase Edge Function to create Stripe Customer, Subscription, or Checkout Session; no webhook endpoint to receive `customer.subscription.updated` / `created` / `deleted` and call `setSubscriptionStatus()` (or update `users` directly). |
| **Daily insult delivery** | No cron/Edge Function to send daily insult at 8am; only in-app fetch on Dashboard. No server-side use of insult level or push token. |
| **Missed-task / streak-reset notifications** | `getMissedTaskInsult` and `getStreakResetInsult` exist but are never used; no scheduled or event-driven logic to detect missed day or streak reset and send local or push notification. |
| **Finance mode date picker** | FinanceModeScreen uses fixed `entryDate = todayString()`; no Calendar or date input to log for past dates. |
| **Phone auth** | PRD mentions phone sign-up; only email/password is implemented in `useAuth.ts` and LoginScreen. |

---

## 3. Likely Runtime Errors

| Scenario | File(s) | Cause |
|----------|---------|--------|
| **Empty Supabase env** | `src/services/supabaseClient.ts` | `EXPO_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` empty → `createClient('', '')` → all Supabase requests fail (invalid URL / auth). |
| **Supabase not configured** | Any screen calling `supabase` or API | Same as above; first API call (e.g. getSession, getUserProfile) will throw or return error. |
| **Schema not run** | All API calls | Missing tables → Supabase returns 404/500; e.g. getUserProfile fails, useAuth may show Login despite session if profile fetch fails. |
| **Trigger not run** | `useAuth.ts` | If `handle_new_user` trigger is not created, new sign-ups have no `public.users` row. First `getUserProfile` returns null → `createUser` runs. If RLS or insert fails, user stays null and Login is shown with an existing auth session. |
| **Insults table empty** | `src/services/api/insultApi.ts`, `src/utils/insultEngine.ts` | `getRandomInsult` returns null; insultEngine falls back to FALLBACK_INSULTS, so no hard crash. |
| **createUser throws** | `src/hooks/useAuth.ts` (onAuthStateChange) | If upsert fails (e.g. RLS, network), the error is uncaught and can break auth state; setUser(profile) never runs. |
| **activateMode / updateStreak upsert conflict** | `userApi.ts`, `streakApi.ts` | Supabase/PostgREST `onConflict: 'user_id,mode_type'` must match a unique constraint. Schema has `UNIQUE(user_id, mode_type)`. If constraint name differs or schema was altered, upsert could error. |
| **Expo Notifications trigger** | `src/services/notificationService.ts` | `scheduleNotificationAsync` with `trigger: null` (immediate) is valid; if `SchedulableTriggerInputTypes.DAILY` or channelId is wrong for the Expo SDK version, scheduling could throw when/if ever called. |
| **SecureStore on web** | `src/services/supabaseClient.ts` | `expo-secure-store` may not be available or may throw on web; not guarded. |

---

## 4. TODOs Before Closed Beta

1. **Auth & profile**  
   - Pass `loading` from `AppNavigator` to `LoginScreen` and show loading on submit.  
   - Ensure schema is applied and trigger `handle_new_user` exists so every new user gets a `public.users` row (or handle createUser failure in useAuth with try/catch and retry/toast).

2. **Notifications**  
   - On login (or when profile loads with `notifications_enabled`), call `scheduleNotifications(user.notifications_enabled)` and optionally `requestNotificationPermissionAndToken()`.  
   - Store push token (e.g. in `users` or `push_tokens`) and use it in an Edge Function for daily/missed-task alerts.  
   - In ProfileScreen, when toggling notifications off, call `cancelAllScheduledNotificationsAsync()` (or equivalent from notificationService).

3. **Stripe**  
   - Implement Edge Function to create Stripe Customer (if needed) and Subscription/Checkout Session with trial.  
   - In app, call that function from `startSubscriptionFlow`, then open Stripe Payment Sheet or redirect to Checkout.  
   - Add webhook (Edge Function or external) for subscription events and call `setSubscriptionStatus(userId, active, expiration)` (or update `users` in SQL).  
   - SubscriptionScreen: add loading state and error handling; disable button while request in progress.

4. **Data & UX**  
   - Fix StudentModeScreen: add error handling for log failure.  
   - FinanceModeScreen: add date selection (e.g. Calendar or date picker) so users can log savings for past dates.  
   - Add error toasts or inline errors for API failures (study log, workout log, finance log, profile update).

5. **Schema & seed**  
   - Run `supabase/schema.sql` as a role that can create triggers on `auth.users` (e.g. service role).  
   - Insults seed: re-running script inserts duplicates (no unique on content). Either add unique constraint and ON CONFLICT or run seed once; document in README.

6. **Environment**  
   - Document required env vars (Supabase URL/key, optional Stripe key, optional EXPO_PUBLIC_PROJECT_ID for push).  
   - Validate or fail fast when Supabase URL/key are missing (e.g. in supabaseClient or at app init).

---

## 5. Stripe Subscription State — Not Connected

| Location | Issue |
|----------|--------|
| **`src/services/stripeService.ts`** | `startSubscriptionFlow()` always returns `{ success: true }`; does not call Stripe, does not call `setSubscriptionStatus()`. |
| **`src/services/api/subscriptionApi.ts`** | `setSubscriptionStatus()` is never called by the app or any webhook. Only `checkSubscriptionStatus()` is used (Dashboard, Profile, SubscriptionScreen). |
| **`src/navigation/AppNavigator.tsx`** | After `onSubscribe(plan)`, calls `refreshProfile()` so `user.bully_plus_active` is refetched from DB; DB is never updated by Stripe flow, so state never becomes true. |
| **`src/screens/SubscriptionScreen.tsx`** | No loading during subscribe; no error message if flow fails. Assumes success. |
| **Backend** | No Edge Function or webhook to create Stripe subscription or to update `users.bully_plus_active` / `bully_plus_expiration` from Stripe events. |

**Required for subscription to work:** (1) Backend that creates Stripe subscription and returns client secret or URL, (2) App uses Stripe SDK to complete payment, (3) Webhook handler that updates `users` (or calls `setSubscriptionStatus`) on subscription lifecycle events.

---

## 6. Supabase Auth & RLS — Where Flow Can Break

| Location | Risk |
|----------|------|
| **`supabase/schema.sql`** | If RLS is enabled before trigger is created, or trigger is created with wrong owner, `handle_new_user` may not run or may not have permission to INSERT into `public.users`. Trigger runs as SECURITY DEFINER (owner of function); ensure that owner can insert into `public.users`. |
| **`public.users`** | No INSERT policy for service role if you ever insert from Edge Function with service role; anon has "insert own row" only. For trigger, definer bypasses RLS. |
| **`src/hooks/useAuth.ts`** | On first load, `getSession()` then `getUserProfile(s.user.id)`. If `public.users` has no row (trigger failed or user created before trigger), profile is null; code then calls `createUser()`. If createUser throws (e.g. network, RLS), error is uncaught and `setUser(profile)` never runs — user sees Login despite having a session. |
| **`src/services/api/userApi.ts`** | `createUser` uses upsert with `id: user.id`. RLS "Users can insert own row" WITH CHECK (auth.uid() = id) — so insert only works when auth.uid() equals the row id. Correct for signed-in user. |
| **`src/services/api/userApi.ts`** | `activateMode` upsert: user_modes policy "FOR ALL USING (auth.uid() = user_id)". Insert/update with user_id = auth.uid() is allowed. |
| **`streaks` table** | First-time user has no streak row; `getStreak` returns null. `updateStreak` uses upsert — INSERT requires "Streaks by user" USING (auth.uid() = user_id). Insert with user_id = current user is allowed. |
| **`insults` table** | Policy "FOR SELECT TO authenticated". No INSERT/UPDATE for anon; only SELECT. Seed must run as role with insert rights (e.g. service_role or before RLS). Re-running seed as anon would fail. |
| **`notifications` table** | "FOR ALL USING (auth.uid() = user_id)". App can insert when user_id = auth.uid(). Fine for logging. |
| **Auth state vs profile** | If Supabase returns 401 (e.g. expired session, invalid token), getSession or getUserProfile may fail. useAuth does not explicitly handle 401 to force re-login or clear session; could leave app in inconsistent state. |

---

## Summary Table

| Category | Fully working | Partially implemented | Stubbed | Broken |
|----------|----------------|-----------------------|--------|--------|
| **Screens** | 3 (Onboarding, Dashboard, GymMode) | 4 (Login, Student, Finance, Profile) | 1 (Subscription) | 0 |
| **Features** | Auth, profile, modes, study, gym, finance, insults, navigation | — | Notifications, Stripe | 0 |
| **Components** | 4 (Button, Card, Calendar, ModeSelector) | 0 | 0 | 0 |

**Critical path for closed beta:** Wire LoginScreen loading, fix StudentModeScreen import, connect notifications to Profile and app init, implement Stripe flow + webhook, add error handling around createUser and API calls, validate/env guard Supabase client.
