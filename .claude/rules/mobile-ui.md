---
paths:
  - "mobile/app/**"
  - "mobile/src/**/*.tsx"
---

# Mobile UI rules

- Colors, spacing, radii and type come from `@/theme` (`useTheme()` / tokens). Do not hardcode hex colors or add new imports of `@/shared/theme/theme`.
- Reuse `@/components/primitives` (`AppButton`, `AppCard`, `HeroStat`, `ProgressBar`, `StreakRing`, `WeekDots`, ...) before writing a new component. Do not create another button or progress bar.
- Accessibility on every interactive element:
  - `accessibilityRole` (`button`, `checkbox`, `link`, `tab`...) and an `accessibilityLabel` that says what it does.
  - `accessibilityState` for toggles and selection (`{ checked }`, `{ selected }`, `{ disabled }`).
  - Never show state by color alone; add an icon or text. See `src/features/dashboard/components/TaskChecklistRow.tsx` for a good example.
  - Respect dynamic type: avoid fixed heights around text.
- Both light and dark mode must work; check against the theme provider, not the static dark palette.
- Screens in `mobile/app/` stay thin: compose feature components and hooks, no business logic.
- Timers and intervals must be cleaned up in the effect's return.
