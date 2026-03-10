# Bully — Alpha

Lifestyle accountability app: discipline through humor, reminders, and streak tracking.

- **Student Mode**: study calendar, session logging, streak
- **Gym Mode**: workout calendar, logging, streak  
- **Finance Mode**: weekly savings goal, no streaks

Stack: React Native (Expo), TypeScript, Supabase, Stripe.

## Setup

1. **Install dependencies**

   ```bash
   cd bully-app
   npm install
   ```

2. **Supabase**

   - Create a project at [supabase.com](https://supabase.com).
   - In SQL Editor, run `supabase/schema.sql`.
   - In Project Settings → API copy URL and anon key.

3. **Environment**

   - Copy `.env.example` to `.env` (or set env in Expo).
   - Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

4. **Run**

   ```bash
   npx expo start
   ```

   Then press `i` for iOS or `a` for Android.

   **Assets:** If the app complains about missing `assets/icon.png` or `assets/splash.png`, add placeholder images to `assets/` or copy the `assets` folder from a new Expo project (`npx create-expo-app@latest temp --template blank-typescript`, then copy `temp/assets` into `bully-app/`).

## Project structure

- `src/components` — Button, Card, Calendar, ModeSelector
- `src/screens` — Login, Onboarding, Dashboard, Student/Gym/Finance modes, Subscription, Profile
- `src/services` — Supabase client, API (user, workout, study, finance, streak, insult, subscription), streakService, notificationService, stripeService
- `src/hooks` — useAuth, useStreaks, useModes
- `src/utils` — insultEngine, streakCalculator, notificationScheduler
- `src/theme` — colors (primary #FF7A00, accent #007BFF)
- `supabase/schema.sql` — tables and RLS

## Auth

Supabase Auth with email/password. Profile stored in `public.users`; create/update on sign-in/sign-up.

## Streaks

- **Student**: one study session per day; miss a day → streak resets.
- **Gym**: one workout per day; same rule.
- **Finance**: no streaks.

## Bully+

- Monthly $4.99, Yearly $39.99, 7-day trial.
- Alpha: subscription flow is stubbed; wire Stripe + webhook to update `users.bully_plus_active` / `bully_plus_expiration`.

## Notifications

Expo Notifications for local scheduling. Daily reminder and missed-task alerts; register push token for server-sent insults (Edge Function later).
