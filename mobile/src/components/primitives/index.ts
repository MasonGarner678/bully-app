/**
 * Bully theme primitives v2 — themed building blocks built on `@/theme`.
 *
 * These components do not depend on Supabase, routes, Plus, notifications,
 * or feature services. They consume tokens, mode accents, and haptics.
 */

export { AppButton } from './AppButton';
export type {
  AppButtonProps,
  AppButtonSize,
  AppButtonVariant,
} from './AppButton';

export { AppCard } from './AppCard';
export type { AppCardProps, AppCardVariant } from './AppCard';

export { ModePill } from './ModePill';
export type { ModePillProps, ModePillInput } from './ModePill';

export { StreakRing } from './StreakRing';
export type { StreakRingProps } from './StreakRing';

export { WeekDots } from './WeekDots';
export type { WeekDotsProps } from './WeekDots';

export { ProgressBar } from './ProgressBar';
export type { ProgressBarProps } from './ProgressBar';

export { HeroStat } from './HeroStat';
export type { HeroStatAlign, HeroStatProps, HeroStatTrend } from './HeroStat';

export { RealityCheckCard } from './RealityCheckCard';
export type {
  RealityCheckCardProps,
  RealityCheckSeverity,
} from './RealityCheckCard';
