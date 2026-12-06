# Bully

Accountability / self-improvement mobile app: Gym, Money, School (plus Discipline and Confidence) modes, "reality check" bully messaging, discipline score, streaks, achievements, and a premium "Plus" tier.

Current state and known problems: `docs/discovery-report-2026-12.md`. Read it before large changes.

## Layout

- `mobile/` is **the only app**: Expo SDK 54, React Native 0.81, React 19, expo-router 6, TypeScript strict.
  - `mobile/app/`: routes (expo-router). Keep screens thin.
  - `mobile/src/features/<feature>/{components,hooks,services,data,types}`: feature code. Logic lives in `services/`, not in screens.
  - `mobile/src/services/`: Supabase client (`supabase/client.ts`), Supabase data access (`data/*`), edge-backend client (`api/*`).
  - `mobile/src/shared/`: cross-feature services (storage, notifications, logger, bank), UI and legacy theme.
  - `mobile/src/theme/` + `mobile/src/components/primitives/`: **the current design system**.
- `supabase/migrations/`: database schema (the only source of truth for the DB).
- `docs/`: product and engineering docs. `docs/archive/` is historical and does not describe the current code.

## Commands (run from `mobile/`)

- `npm run typecheck`: tsc, must pass.
- `npm run lint`: ESLint (expo config), must have 0 errors.
- `npm run verify`: both of the above. Run before saying work is done.
- `npx expo start`: dev server. Requires `mobile/.env` (copy `mobile/.env.example`).

There are no tests yet. When adding logic to a service, add a test once the Jest baseline exists.

## Conventions

- Imports use the `@/` alias (maps to `mobile/src`). No relative `../` imports across features.
- **Theme:** new or touched UI uses `@/theme` (`useTheme`, tokens) and `@/components/primitives`. Do not add new imports of `@/shared/theme/theme` (static dark palette, being phased out) or `@/constants/theme`.
- **Persistence:** go through the feature's `*Storage.ts` module. AsyncStorage keys must start with `@bully/`. Local storage is the source of truth today; Supabase writes are best-effort until auth exists.
- **Errors:** never write an empty `catch {}` or `.catch(() => {})`. Log through `logger` from `@/shared/services/logger` and fall back explicitly.
- **Accessibility:** every new `Pressable` gets `accessibilityRole` and `accessibilityLabel` (and `accessibilityState` for toggles).
- Keep new components under ~300 lines. Do not grow the 1,000+ line screens; extract instead.

## Hard rules

- Never commit `mobile/.env` or any `.env*` other than `.env.example`. Only public `EXPO_PUBLIC_*` values may reach the client: never a service-role key.
- Schema changes are a **new** file in `supabase/migrations/` (`YYYYMMDDHHMMSS_description.sql`). Never edit an existing migration.
- Every table has RLS enabled. Clients must never be able to write `entitlements` or `subscriptions` (Plus status must come from the server or a store webhook).
- Do not commit to `main`; work on a branch and open a PR.

## Founder infrastructure preferences (see `docs/adr/`)

- Supabase-native first (Postgres + RLS, Auth, Edge Functions); adopt other Supabase services or third parties only when a feature needs them (ADR 0001).
- Auth: anonymous-first, upgraded in place (same user id) to email OTP / Apple / Google; sensitive financial features require a permanent account, enforced server-side via the `is_anonymous` JWT claim; encrypted session storage; CAPTCHA + Auth rate limits (ADR 0003).
- Environments: local Supabase CLI → staging (Bully Alpha `xjgzmxgbbwcwadzrnwff`) → production (created at launch). Bully and PlugdIN are separate projects (ADR 0002).
- Supabase MCP: use the project-scoped read-only server in `.mcp.json`.
- **Ask the founder first, every time**, before: touching any PlugdIN project; restoring/creating/pausing projects or other paid resources; applying or pushing migrations to a hosted project; write SQL; deploying functions or setting secrets; changing dashboard/Auth settings; printing credentials.

## Known gaps (do not "fix" silently; they need a product decision)

- Anonymous auth only (Phase 2); permanent-account upgrade, secure session storage and account deletion are Phase 3 (ADR 0003). Bully Alpha is paused, so the app runs on local data.
- No purchase flow for Plus; the IAP provider is undecided.
- The edge backend (`EXPO_PUBLIC_API_URL`: AI, Plaid, Plus status) is not in this repo.
