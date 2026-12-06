# Bully — Project Discovery Report

**Date:** 2 December 2026 · **Scope:** read-only discovery · **Repo:** `github.com/MasonGarner678/bully-app` @ `4e4c676` (main)

All paths below are relative to `bully-app/`. Nothing in the repository was modified, installed, built or run.

Every finding carries one of four tags:

- **[F] Fact:** verified in source or git.
- **[I] Inference:** a reasoned conclusion that has not been checked by running the app.
- **[R] Recommendation.**
- **[U] Unknown.**

> **Note on the working copy:** the app copied the repo into `C:\dev\bully\bully-app` without its `.git` folder and without the tracked `mobile/.env`, so the folder is a plain snapshot, not a git repository. All git facts in this report come from a fresh clone of GitHub.

---

## 1. Executive summary

Bully is an **Expo / React Native app** in `mobile/` with about 30k lines of TypeScript. Its UI is broad and fairly polished: Gym, Money and School modes, a discipline score, streaks, achievements, "reality check" messaging and local notifications. In practice, though, **it runs as a single-device, offline app**:

- **[F]** There is no sign-in, sign-up or anonymous auth anywhere in `mobile/`. Every Supabase call goes through `requireAuthenticatedUserId()`, which throws, and the code then silently falls back to AsyncStorage.
- **[F]** There is no purchase path. The Plus paywall says *"Checkout via Stripe is coming soon"* (`mobile/app/plus.tsx:115`). No IAP, RevenueCat or Stripe SDK is installed.
- **[F]** The backend schema exists: one migration with 29 tables, and RLS is enabled on all of them. But the server code the app calls (AI, Plaid, Plus status) is **not in the repo**.
- **[F]** The last commit, "massive bully ui rebuild" on 2026‑05‑18, **deleted the tab-bar layout, the root `app/index.tsx`, the ESLint config, both READMEs, `.env.example` and all original design docs**, and **added `mobile/.env`** to git.

**[I] Overall verdict:** this is a strong **UI prototype / local MVP**, not a production app. To reach a shippable alpha it needs:

- authentication
- real in-app purchases
- navigation repairs
- RLS hardening
- a minimal test and CI baseline
- consolidation of duplicated theme and primitive code

The feature logic (discipline engine, gym adaptation, finance pace, study missions) is worth keeping.

---

## 2. Current product state

### Timeline

There are 18 commits, all by one author, on `main` only. There are no tags and no other branches.

| Date | Commit | Milestone |
|---|---|---|
| 2026‑03‑10 | `205b86b` / `8ded0fc` | Design docs uploaded. A first app is built in top-level `src/` (React Navigation, email login, Stripe stub). |
| 2026‑03‑11 | `b0e3cba` | "Phase 1‑2": a new Expo Router app in `mobile/` with onboarding and architecture. **The `src/` app is abandoned from here; it was never touched again.** |
| 2026‑03‑12 | `f0acd6b`…`382093e` | Gym mode, tasks, streaks, reality-check tone. |
| 2026‑03‑29/30 | `68adf2b`…`bcee77b` | Finance mode, hero/theme polish. `.expo/metro` caches were accidentally committed. |
| 2026‑04‑06 | `3a25a87` | "Frontend MVP complete": refactor into `mobile/src/features/*`, profile, achievements, notifications, Plus structure. |
| 2026‑04‑17 | `20f1713` "update" | **Backend wiring**: `services/data/*` Supabase services, the 624-line migration, Plaid/AI edge clients, push registration. |
| 2026‑05‑18 | `4e4c676` | "Massive UI rebuild": new `src/theme` + `src/components/primitives`, and the deletions listed in §1. **This is the last activity, about 6.5 months ago.** |

### Original intent

Recovered from the deleted docs (`Bully_PRD_Alpha.docx` and others, in git at `4e4c676~1`):

- Student, Gym and Finance modes.
- Four insult levels: Friendly, Tough Love, Savage, Nuclear.
- Bully+ at **$4.99/month or $39.99/year with a 7-day trial**. It would include streak saves and restore, insult packs and budget customization.
- Supabase auth via **email + phone**, Stripe billing and Expo push.

**[F]** The current code has drifted from that plan:

- There are extra "Discipline" and "Confidence" modes.
- The schema uses `profiles` and 29 tables, not the PRD's 7.
- Streak saves are not implemented.

### What a user can actually do today

[I] This assumes the Supabase env vars are present. Without them the app crashes at launch; see Risk 2.

1. **Gym day:** open the app on the Gym home screen. See today's fixed-plan workout and check off exercises. The adaptive ±1 set/rep offsets, streak, discipline score and reality line all update.
2. **Money tracking:** switch modes and land on **seeded fake data** ($2,800 budget, sample expenses, $1,200 paycheck). From there you can add or edit expenses and income, view transactions, use the shopping list and do a finance check-in.
3. **School:** deadlines, a Pomodoro timer that runs only while the app is in the foreground, study sets and a rule-based study mission.
4. **Daily loop:** check-in modal, then discipline score, streak and achievement toast. Local notifications fire at 08:00, 13:30 and 20:00, plus nudges.
5. **Dead ends:** the Plus paywall has no way to buy. Groups require auth. Profile and onboarding can't be reached (see §4).

---

## 3. Repository and architecture map

```
bully-app/
├── mobile/                  ← THE LIVE APP (Expo SDK 54, RN 0.81.5, React 19.1, expo-router 6, TS 5.8 strict)
│   ├── app/                 ← expo-router routes (no (tabs)/_layout.tsx, no index.tsx)
│   │   ├── (tabs)/index.tsx      home, 1,711 lines
│   │   ├── (tabs)/profile.tsx    1,760 lines, orphaned
│   │   ├── onboarding/ modes/ finance/ group/ achievements plus daily-check-in gym-exercise-search
│   ├── src/
│   │   ├── features/{gym,finance,student,streaks,plus,achievements,dashboard,auth,profile}
│   │   │      components / hooks / services (*Storage.ts = AsyncStorage + best-effort Supabase) / data
│   │   ├── services/supabase/client.ts   supabase-js, throws at import if env missing (:43)
│   │   ├── services/data/*               real Supabase queries (all need an auth user)
│   │   ├── services/api/{edgeClient,aiService}  → ${EXPO_PUBLIC_API_URL}/… (server not in repo)
│   │   ├── shared/{services,theme,ui,data,hooks}  notifications, bank/Plaid client, analytics (local only)
│   │   ├── theme/ + components/primitives/        NEW design system from the last commit
│   ├── constants/theme.ts   Expo template leftover (unused)
│   ├── scripts/             postinstall RN .d.ts patcher; one-shot codemod; Expo reset-project
│   └── app.json             still template identity: name/slug "mobile", no bundle IDs, no EAS projectId
├── src/                     ← LEGACY first app (React Navigation). No package.json; nothing imports it. Dead.
├── supabase/migrations/20260417_foundation_lock.sql   29 tables, RLS on all, triggers
└── docs/COMPLETION-AUDIT.md ← describes the legacy src/ app; stale and misleading
```

### Facts about the architecture

- **[F] State management.** Feature hooks sit over `*Storage.ts` modules: AsyncStorage first, with a write-through to Supabase that swallows errors. React contexts hold Gym OS, Achievements, Theme and Appearance. There is no global store or query library.
- **[F] Navigation.** A single root `Stack` (`mobile/app/_layout.tsx:50-62`). It declares `name="index"`, but there is no `app/index.tsx`. `(tabs)` is now a plain group with no tab bar.
- **[F] Auth.** None. See §1.
- **[F] Database.** `profiles` comes from an `auth.users` trigger. The other tables are `user_mode_state`, `streaks`, gym (5), finance (5), study (6), groups (5), `entitlements`, `ai_events` and `ai_recommendations`. Mobile code names match the schema. The legacy `src/` targets tables that **don't exist** (`users`, `finance_logs`, `insults`…).
- **[F] API integrations.** Supabase (client-side), plus an unnamed edge backend at `EXPO_PUBLIC_API_URL` with the routes `ai/insight`, `plus/subscription/status`, `plaid/link/token/create`, `plaid/item/public_token/exchange` and `plaid/transactions/sync`. There is no `supabase/functions/` folder.
- **[F] Environment.** Four variables are read: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_PLAID_DEV_PUBLIC_TOKEN`.
  - The committed `mobile/.env` holds the Supabase URL, a publishable-format anon key, a short Stripe placeholder and an Expo project ID. **The last two are read only by dead legacy code.**
  - Values were not inspected beyond format.
- **[F] Design system.** There are **four theme modules**:
  - `src/theme` (31 importers)
  - `src/shared/theme/theme.ts`, which is static dark (57 importers)
  - `src/constants/theme.ts` (dead)
  - `mobile/constants/theme.ts` (dead)

  There are also two ProgressBars and two button families. The new primitives (`AppButton`, `AppCard`, `HeroStat`, `StreakRing`, `WeekDots`…) are the intended direction **[I]**.
- **[F] Testing.** None: no test files, no Jest config, no test script.
- **[F] CI/CD.** None: no `.github/`, no `eas.json`, no fastlane.

---

## 4. Feature implementation matrix

| Feature | Status | Evidence |
|---|---|---|
| Authentication | **Not implemented** | No sign-in calls in `mobile/`. Profile shows "Sign in (coming soon)" (`app/(tabs)/profile.tsx:1249`). |
| Onboarding (focus, intensity) | **Broken (unreachable)** | Screens work and save to AsyncStorage (`app/onboarding/finish.tsx:23-29`). No first-run redirect exists: `OnboardingGuard` only redirects people *out* (`features/auth/components/onboarding-guard.tsx:22-28`). The only entry is "Reset onboarding" on the orphaned profile screen (`profile.tsx:1286`). |
| Tab navigation / profile access | **Broken** | `(tabs)/_layout.tsx` was deleted in `4e4c676`. Nothing links to `/profile`. |
| Mode switching | Implemented | `features/auth/hooks/useStoredPreferences.ts:102-109`. Discipline and Confidence are Plus-gated (`app/modes/index.tsx:16,33-40`), so in practice they can never be unlocked. |
| Home tasks / checklist | Implemented (local) | `features/dashboard/services/taskStorage.ts:36-61`. |
| Gym workouts / weekly planner | Implemented (static plan) | "Simple mock program for the week" (`features/gym/data/gymWorkouts.ts:31`). |
| Gym exercise library / search | Implemented (minimal) | 14 hardcoded exercises with substring search and icon placeholders. No external API. |
| Gym adaptive progression | Implemented (simple) | `features/gym/services/gymAdaptive.ts:29-43`. |
| Finance expenses / income / transactions | Implemented (local) | `app/finance/add-expense.tsx`, `transactions.tsx`. |
| Finance first-run data | **Placeholder / mock shown to users** | `seedMockState()` (`features/finance/services/financeStorage.ts:41-90`). |
| Budget | Partially implemented | Route only redirects (`app/finance/budget.tsx:7`). Cap editor is a TODO (`BudgetCard.tsx:5`). |
| Shopping list | Implemented (local) | `app/finance/shopping-list.tsx` (1,002 lines). |
| Finance subscriptions tracker | Partially implemented | Display and delete only. Cancellation planning is a no-op TODO (`FinanceSubscriptionsSection.tsx:224`). |
| Bank linking (Plaid) | **Placeholder** | No Plaid SDK. Shows "Plaid Link UI pending" (`FinanceTrainerSection.tsx:494-505`). Hardcoded `'local-user'` id (`useBankIntegration.ts:12`). |
| AI insights | **Placeholder** | One call, which falls back to static copy (`services/api/aiService.ts`). Everything else is TODO. |
| Student deadlines / content / missions | Implemented (local, rule-based) | `features/student/services/*`. |
| Pomodoro | Partially implemented | Foreground-only `setInterval` with side effects inside a state updater (`usePomodoroTimer.ts:43-56`). |
| Streaks | Implemented (local) | `features/streaks/services/streakStorage.ts`. |
| Discipline score | Implemented | Weighted 0-100 (`features/streaks/services/discipline/engine.ts:10-16`). It **gives partial credit with no data**: 45% of checklist points and 35% of finance points (`:39-41`, `:88`). |
| Achievements | Implemented, **inconsistent** | Only 4 rules. Titles in `achievementCatalog.ts:45-78` don't match `achievementSync.ts:9-14`. |
| Reality-check ("bully") messaging | Implemented; **intensity ignored** | `shared/services/realityCheckEngine.ts:275` takes no intensity input. The medium and ruthless notification copy are identical (`notificationService.ts:46-60`). `realityCheckMessages.ts` is dead. |
| Insult intensity levels | Partially implemented | Saved in onboarding and profile, but barely affects output. |
| Local notifications | Implemented; **requires runtime verification** | `shared/services/notificationService.ts:29-33, 269, 276-310, 360-391, 450-471`. |
| Push notifications | Not implemented | Token registration only, which needs auth and an EAS projectId; both are missing. No sender exists. |
| Plus subscription | **Placeholder** | No purchase flow. The entitlement logic is client-trustable (see Risk 3). |
| Streak saves / restore (PRD Plus feature) | Not implemented | Not found in code. |
| Groups / social | **Broken** | Supabase-only, so with no auth it shows empty lists or throws. Reachable only from the orphaned profile. Likely RLS recursion (see §5). |
| Daily check-in | Implemented | `app/daily-check-in.tsx:37-46`. |
| Light/dark appearance | Partially implemented | The toggle persists, but 57 files use the static dark palette. |
| Analytics | Placeholder | Local ring buffer only (`shared/services/analytics.ts`). |
| Crash / error reporting | Not implemented | Zero `console.*` calls and no Sentry or similar. |
| Supabase sync for all features | **Requires runtime verification** (likely non-functional) | Blocked by missing auth. The finance sync would also fail the `categories` FK (see Risk 6). |

---

## 5. Engineering health assessment

### Verified problems

**Security**

- **[F] Users can grant themselves Plus.**
  - The RLS policies `entitlements_self` and `subscriptions_self` are `for all … with check (auth.uid() = user_id)`, so any signed-in user can insert an `active` entitlement (`supabase/migrations/20260417_foundation_lock.sql` around L494 and L558).
  - Locally, `toState` treats `stripeStatus === 'active'` as Plus without any `__DEV__` check. Because `activatePlusStub` writes `stripeStatus: 'active'`, its dev-only guard does nothing (`features/plus/services/plusService.ts:58-59, 133-142`).
- **[F] Group permissions are too loose.**
  - `group_members_self_join` lets a user join any group with any role, including `owner`.
  - Group posts, challenges and entries use `for all using is_group_member(...)`, so any member can edit or delete other members' rows.
- **[F] `mobile/.env` is committed to git** (added in `4e4c676`). The values look like public-by-design (`EXPO_PUBLIC_*`, publishable-format anon key), but committing env files sets a bad precedent, and `.env.example` was deleted in the same commit.
- **[F] Sensitive data is stored in plaintext AsyncStorage.** This includes finance, bank, profile and study data. The Plaid backend is sent a client-supplied `userId` (`'local-user'`).

**Robustness**

- **[F] Import-time crash.** `export const supabase = getSupabaseClient()` (`services/supabase/client.ts:43`) throws when the env vars are missing, and almost every storage module imports it.
- **[F] Silent failure everywhere.** There are 51 bare `catch {}` blocks, 16 `.catch(() => {})` calls, no logging and no crash reporting.
- **[F] Finance remote sync deletes before it inserts.** `setFinanceStateRemote` deletes all rows and then inserts them, with no transaction (`services/data/financeService.ts:235-260`).
- **[F] "Reset all local data" misses gym data.** It clears only `@bully/` keys, while the gym keys are unprefixed (`shared/services/storage.ts:268-272` vs `gymOsStorage.ts:13-16`).

**Maintainability**

- **[F]** Five files are over 1,000 lines: `GymDashboardSection.tsx` (1,815), `profile.tsx` (1,760), `(tabs)/index.tsx` (1,711), `StudentDashboardSection.tsx` (1,205) and `shopping-list.tsx` (1,002).
- **[F]** There are four theme systems, duplicated primitives, two `plusService` modules, two achievement rule sets and byte-identical `src/MainTabs.tsx` / `src/navigation/MainTabs.tsx`.
- **[F]** About 15 components are exported but never rendered, including `PlusFeatureGate`, `StatCard`, `BullyMessageCard` and `DisciplineScoreWeekBars`. Many finance components are 2-line re-export stubs. There are about 60 TODO/FIXME comments.
- **[F]** The legacy `src/` tree (about 3.5k lines) and the stale `docs/COMPLETION-AUDIT.md` describe a different app. Of 5 audit claims spot-checked, 3 were false for the current code.

**Tooling**

- **[F]** There are no tests and no lint config; the `lint` script would scaffold one.
- **[F]** `scripts/reset-project.js` (an Expo template script that deletes `app/`) is still wired as an npm script.
- **[F]** `scripts/fix-imports.mjs` is a stale codemod that does blind find-and-replace.

**Release readiness**

- **[F]** `app.json` still has the Expo template identity: name/slug/scheme `"mobile"`, no `ios.bundleIdentifier` or `android.package`, no `extra.eas.projectId`, and probably template icons.

**Accessibility**

- **[F]** There are 149 `Pressable`s but only 18 `accessibilityLabel`s. `StudentDashboardSection` has 28 pressables and no labels. There are 71 literal `fontSize`s with no font-scale handling. `WeekDots.tsx:86-89` shows state by colour alone.
- **[F]** One good example to copy: `TaskChecklistRow.tsx:80-81` uses a checkbox role with a checked state.

**Dependencies**

- **[F]** `react-native` uses `^0.81.5`, a caret, where Expo expects an exact pin. `expo-web-browser` and others are unused.
- **[F]** The postinstall script patches `node_modules/react-native` type files and would fail silently after an RN upgrade.

### Suspected problems (need runtime verification)

- **[I] RLS infinite recursion on groups.** `is_group_member()` is not `SECURITY DEFINER` and is used inside `group_members`' own SELECT policy. This typically fails with error 42P17.
- **[I] Finance inserts would fail the foreign key.** `transactions.category_id` references `categories(id)`, but built-in ids like `'food'` are never seeded. Client-generated text primary keys could also collide across users.
- **[I] `listGroupMembers`' `profiles(...)` embed fails.** `group_members.user_id` references `auth.users`, not `profiles`, and `profiles` RLS is self-only.
- **[I] Push token registration fails** on dev/production builds, because there is no `projectId`.
- **[I] The Pomodoro timer drifts or double-counts** under StrictMode or in the background.
- **[I] The redundant Reanimated babel plugin** may double-apply with Reanimated 4.
- **[I] Startup is slow.** There are 42 `AsyncStorage.getItem` calls across 28 files, about 8 data hooks on home, and an achievement sync on every route change.

---

## 6. Top ten technical risks

| # | Risk | Severity | Basis |
|---|---|---|---|
| 1 | **No authentication.** All server features are dead, data lives on one device only, and an uninstall loses everything. | Critical | [F] |
| 2 | **Launch fragility.** Import-time throw without env vars. The working copy has no `.env` or `.git`. `.env` is committed in git with no `.env.example`. | Critical | [F] |
| 3 | **Users can grant themselves Plus.** Through RLS and through local AsyncStorage trust. | High | [F] |
| 4 | **The monetization plan conflicts with store rules.** The PRD and code point to Stripe for a digital subscription. Apple and Google generally require in-app purchase for this, so expect RevenueCat or StoreKit/Play Billing. | High | [I] (policy) |
| 5 | **Navigation is broken.** No tab bar, onboarding never shown to new users, profile and groups orphaned, a phantom `index` route. | High | [F] |
| 6 | **The data sync design is unsafe.** Delete-then-insert, an unseeded category FK, silent fallbacks, and no conflict or retry handling between AsyncStorage and Supabase. | High | [F]/[I] |
| 7 | **The backend is missing from the repo.** The AI, Plaid and Plus-status routes have no source, and it is unknown whether they exist anywhere. | High | [F]/[U] |
| 8 | **No quality safety net.** No tests, CI, lint config, logging or crash reporting. | High | [F] |
| 9 | **Not shippable as configured.** Template `app.json`, no bundle IDs, no EAS config, likely template icons. | Medium | [F] |
| 10 | **Fragmentation slows every change.** Four theme systems, a dead legacy app, 1,000+ line screens and stale docs. AI agents in particular will pick the wrong pattern. | Medium | [F] |

---

## 7. Existing AI development configuration

- **[F]** There is no `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `.cursor/`, `.mcp.json` or Copilot instructions in the snapshot or in git.
- **[F]** `src/navigation/Bully cursor.code-workspace` is a stray Cursor/VS Code workspace with no settings. It points three directories up.
- **[F]** The deleted `Bully_Cursor_Build_Prompt.docx` was a 58-word build prompt: Expo + Supabase + Stripe, email/phone auth, the PRD table list, "clean architecture". The `.gitignore` mentions "Lovable/browser exports".
  - **[I]** The project was built mostly by AI tools (Cursor, maybe Lovable) without persistent project rules. That would explain the duplicated systems and inconsistent patterns.
- **[U]** The snapshot excludes `.claude/` and `.vscode/`. Git shows neither, so they never existed in the repo, but local copies on another machine are unknown.

---

## 8. Recommended Claude development environment

These recommendations are scoped to what this repo needs: one developer, one Expo app, one Supabase project. **[R]** throughout.

### 8.1 `CLAUDE.md` (repo root)

Keep it short (under 150 lines) and factual:

- **What is live:** `mobile/` only. `src/` at the root is legacy; don't read it, extend it or copy from it, until it is deleted.
- **Commands:** `cd mobile && npm run typecheck`, `npm run lint`, `npm test` (once added), and `npx expo start`.
- **Architecture rules:**
  - feature folders under `mobile/src/features/<feature>/{components,hooks,services,data,types}`
  - the `@/` alias
  - screens are thin, logic lives in services
- **Design system rule:** use only `@/theme` and `@/components/primitives`. Never import `@/shared/theme/theme` in new code (migrate when touching a file).
- **Data rule:** every persistence change goes through the feature `*Storage.ts` module. Prefix every AsyncStorage key with `@bully/`. No silent `catch {}`; log through a shared logger.
- **Supabase rule:** schema changes only as a new file in `supabase/migrations/`. Every table needs RLS. Clients never write `entitlements` or `subscriptions`.
- **Security rule:** never commit `.env*`. Only `EXPO_PUBLIC_*` values may reach the client.
- **Definition of done:** typecheck, lint and tests pass, and a11y labels are on new pressables.

### 8.2 Modular rules (`.claude/rules/` or path-scoped sections)

Add only three:

1. `mobile-ui.md`: theme tokens, primitives, accessibility, font scaling, a max ~300 lines per new component.
2. `supabase.md`: migration conventions, the RLS checklist, `SECURITY DEFINER` guidance, service-role boundaries.
3. `monetization.md`: once the IAP provider is chosen, entitlement is decided server-side or by webhook only.

### 8.3 Subagents

Add two, because they map to this repo's real failure modes:

- **`rls-security-reviewer`** (read-only): reviews any migration or `services/data` diff for RLS gaps, client-trust issues and secrets.
- **`mobile-ui-reviewer`** (read-only): checks theme-system usage, primitives reuse, a11y labels and component size.

Don't add generic architect/planner/tester agents yet; the built-in Plan and Explore agents cover that.

### 8.4 Skills

Two to start:

- **`verify-mobile`**: typecheck, lint, test, then `npx expo export` (a smoke bundle) and a report.
- **`new-migration`**: scaffolds a timestamped migration with an RLS template, plus a checklist.

Add `release-build` (EAS) later, when EAS exists.

### 8.5 Hooks / quality gates

- **PreToolUse:** block edits to `.env*`, to `src/` (legacy) until it is deleted, and to already-applied migration files.
- **PostToolUse on `*.ts`/`*.tsx` edits:** run the scoped `tsc --noEmit` (this codebase is about 30k lines, so it's fast enough), or at minimum ESLint on the changed file.
- **Stop hook (optional):** remind to run `verify-mobile` if source files changed.
- **Git pre-commit** (husky or lefthook): lint-staged plus a secret scan such as gitleaks.

### 8.6 MCP integrations

- **Supabase MCP:** already connected in this environment. It is high-value for listing tables and migrations, running advisors (RLS and security lint) and generating TS types. **Use it on a dev branch or project, never with write access to production.**
- **GitHub:** install the plugin, or use the `gh` CLI, for PRs and issues once branch-based work starts.
- **Skip for now:** Figma (no design files are referenced), Playwright (React Native, not web), Datadog, PagerDuty and the other enabled connectors that have no counterpart in this project.

### 8.7 Project memory and shared documentation

- `docs/decisions/` as short ADRs. The first ones: auth method, IAP provider, local-first vs server-first sync, theme consolidation, legacy deletion.
- `docs/product/`: restore the PRD from git history and update it to reflect reality: 5 modes, the intensity levels, the Plus feature list.
- Replace `docs/COMPLETION-AUDIT.md` with this report and archive the old one.
- Use Claude's project memory only for preferences and non-derivable context; put the facts in the docs above.

### 8.8 Claude Cowork integration

Cowork suits the non-code work: the PRD and roadmap, paywall copy and insult-intensity copy, App Store listing assets, and research on pricing, competitors and IAP providers. Store the outputs in `docs/product/` so Claude Code sessions can read them. Keep code changes in Claude Code.

### 8.9 Git workflow

- Protect `main` on GitHub.
- One branch per change (`feat/`, `fix/`, `chore/`), with small PRs and squash-merge.
- Descriptive commit messages instead of "update". Conventional commits are optional.
- Tag releases for every EAS build.
- Restore `.env.example`, remove `mobile/.env` from tracking, and remove the `.DS_Store` files.

### 8.10 Testing and verification

1. **Unit tests first** (jest-expo) for the pure logic that matters most: the discipline engine, streak calculation, finance metrics and pace, gym adaptive, study missions and task date utilities.
2. **Storage and service tests** with mocked AsyncStorage and Supabase.
3. **One E2E smoke flow later** (Maestro): onboarding → check-in → score.
4. **GitHub Actions CI:** typecheck, lint and test on every PR. Add EAS build previews once the app identity is set.

---

## 9. Missing context and open questions

- **[U] Supabase project state.** Is the migration applied to a live project? Is there real user data? Production and dev separation? I can check this with the Supabase MCP, read-only, with your OK.
- **[U] Edge backend.** Does a server at `EXPO_PUBLIC_API_URL` exist (AI / Plaid / Plus routes)? Where is its source?
- **[U] Intent of the last commit.** Was deleting the tab bar, root index, ESLint config and design docs intentional (a mid-rebuild state) or accidental?
- **[U] Auth decision.** Email or phone (PRD), Apple/Google sign-in, or anonymous-first with an upgrade later?
- **[U] Monetization.** Is the PRD pricing still current? Have you considered RevenueCat? Do you have Apple Developer and Google Play accounts?
- **[U] Plaid.** Is real bank linking in scope for alpha? That brings cost, compliance and a backend.
- **[U] Modes.** Are Discipline and Confidence real product scope or experiments? Is Plus-gating them intended?
- **[U] Tone.** Do the PRD's four intensity levels (Friendly → Nuclear) still apply? The code currently barely varies tone.
- **[U] Last known runtime state.** Did the app run on a device after `4e4c676`? On which platform?
- **[U] Groups/social.** Is it in alpha scope?
- **[U] Target date / audience** for the next release (TestFlight alpha?).

---

## 10. Recommended next steps

**Phase 0: restore a sane working copy (no code changes)**

1. Re-clone with git into `C:\dev\bully` (the current folder has no `.git` or `.env`), or `git init` and attach the remote. Get a local `.env` from you or the Supabase dashboard.
2. Answer the open questions in §9, especially auth, IAP and backend location.

**Phase 1: foundation, safety and agent setup** (small PRs)

3. Add `CLAUDE.md`, `.env.example` and the hooks from §8. Untrack `.env` and `.DS_Store`. Delete the legacy `src/`, `reset-project` and `fix-imports.mjs`, and archive the stale audit doc.
4. Restore navigation: the tab layout (or a deliberate alternative), a first-run onboarding redirect, and a reachable profile.
5. Make the Supabase client lazy and non-throwing, and add a logger in place of silent catches.

**Phase 2: make it real**

6. Add auth (decision first). Then fix the sync design: seed categories, upsert instead of delete-then-insert, prefixed keys.
7. Harden RLS: entitlements and subscriptions become read-only for clients, group roles and the definer function are fixed. Run the Supabase advisors.
8. Integrate IAP via RevenueCat or native billing, with server-side entitlement. Remove the client-side Plus trust.

**Phase 3: quality and shipping**

9. Add the Jest baseline on the core engines, plus a CI workflow.
10. Set the app identity (bundle IDs, name, icons) and EAS, then do a TestFlight / internal track build.
11. Then the incremental work: theme consolidation, splitting the 1,000+ line screens, the a11y pass, an intensity-aware messaging engine and streak saves.

*No recommendation in this report has been implemented. This report is for founder review.*

---

## 11. Addendum (2026-12-02): founder infrastructure requirements

*Phases 1 and 2 were implemented after this report (PRs #1 and #2). This addendum folds in the founder's Supabase and auth preferences. The decisions are recorded in `docs/adr/`.*

### What was found (read-only)

- **[F] Organization and plan.** Bully Alpha (`xjgzmxgbbwcwadzrnwff`, paused) is in the **same Pro organization** as PlugdIN. That organization holds one active PlugdIN project and one paused one.
  - The projects are already separate, but billing is shared.
  - The Pro plan's $10 compute credit is used by the active PlugdIN project, so **restoring Bully Alpha adds about $10 a month** while it is active.
- **[F] Supabase MCP access is account-wide and can write.** It can see PlugdIN and has tools that apply migrations, deploy functions and restore projects.
  - This conflicts with the "project-scoped, read-only" requirement.
  - Fix: added `.mcp.json`, pinned to Bully Alpha with `read_only=true`.
  - The account-wide connector should be disabled for Bully sessions. That is the founder's setting to change.
- **[F] No local Supabase stack.** There is no `supabase/config.toml`, so there is no free local development environment yet.
- **[F] Supabase sessions are stored in AsyncStorage, unencrypted.** No Apple, Google or OTP sign-in code or dependencies exist yet.
- **[F] The installed `supabase-js` (2.103) supports `linkIdentity` with native ID tokens.** That means anonymous users can be upgraded to Apple or Google accounts in place, keeping their data.
- **[I] App Store rules that will apply:**
  - In-app account deletion is required once accounts exist (5.1.1(v)).
  - Sign in with Apple is required when Google sign-in is offered (4.8).

### Requirement status

| Requirement | Status | Where |
|---|---|---|
| Anonymous-first with permanent upgrade | Anonymous: done. Upgrade: Phase 3 | ADR 0003 §1 |
| Email OTP, Apple, Google | Not started | ADR 0003 §1 |
| Keep progress on upgrade | Designed: same user id. Conflict policy needs a decision | ADR 0003 §1–2 |
| Permanent account for sensitive financial features | Not started; enforce with the `is_anonymous` JWT claim in RLS | ADR 0003 §3 |
| Secure session persistence and recovery | Not started; encrypted session store | ADR 0003 §4 |
| Comprehensive RLS | Mostly done in Phase 2. Still client-writable: `bank_accounts`, `ai_*`, `notifications`, `streaks` | Setup doc §5 |
| Bot protection and rate limits | Not started; native CAPTCHA plus Auth rate limits | ADR 0003 §5 |
| Supabase-native services where appropriate | Evaluated service by service | ADR 0001 |
| Separate Bully and PlugdIN projects | Done; same organization | ADR 0002 |
| Version-controlled migrations | Done (`supabase/migrations/`) | CLAUDE.md |
| Project-scoped, read-only MCP | Config added; account connector still on | ADR 0002 |
| Development and production isolation | Planned: local CLI, then staging (Alpha), then prod at launch | ADR 0002 |

### Revised next steps

**Phase 3: accounts and environments**
1. Local Supabase stack (`supabase init` and `config.toml` with anonymous sign-ins, CAPTCHA off locally), plus EAS profiles and `APP_ENV`, plus the app identity (bundle id and package).
2. Encrypted session storage (large-secure-store pattern), with migration from the current AsyncStorage session.
3. Upgrade flows:
   - email OTP (`updateUser` then `verifyOtp`)
   - Apple and Google (`linkIdentity` with an ID token)
   - sign-in on a new device
   - the conflict path
4. A migration that makes bank and AI tables server-owned and adds `is_anonymous` checks.
5. The `delete-account` Edge Function and a Settings entry.
6. Bot protection: CAPTCHA widget plus `captchaToken`, and tuned Auth rate limits.
7. A cron job that cleans up stale anonymous users.

Steps 1–5 can be built and tested locally at no cost. Steps 6–7 and every hosted step need the founder's approval (restoring staging and pushing migrations).

**Phase 4: quality and shipping** (this was Phase 3 in §10)
- A Jest baseline and CI.
- TestFlight and an internal track build.
- Moving AI and Plaid into Supabase Edge Functions.
- Creating `bully-prod` at launch.

### Decisions needed from the founder

1. Which features count as "sensitive financial"? Recommended: bank linking and bank-synced data only.
2. Account-conflict policy: merge local-only items into the existing account (recommended), or discard them?
3. How many days before an inactive anonymous account is cleaned up? Suggested: 30.
4. Where does the current `EXPO_PUBLIC_API_URL` backend run? OK to move it into Edge Functions?
5. OK to restore Bully Alpha as staging, at about $10 a month while active, when Phase 3 needs device testing?
6. Which SMTP provider for OTP email, and which CAPTCHA provider (hCaptcha or Turnstile)?
