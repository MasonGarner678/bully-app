/**
 * Read-only achievement UI catalog.
 *
 * This mirrors the rules in `@/features/streaks/services/achievementSync` for
 * the achievements screen UI. The runtime unlock logic still lives in
 * `achievementSync.ts` and `achievementMetrics.ts` — this file only provides
 * presentation metadata (icons, severity, mode, taunt copy, target metric).
 *
 * Keep the IDs in sync with `RULES` in `achievementSync.ts` when adding new
 * achievements.
 *
 * TODO: When the achievement catalog grows beyond a handful of rules, derive
 * this list from a shared source instead of mirroring it manually.
 */

import type { AchievementMetrics } from '@/features/streaks/services/achievementMetrics';

export type AchievementMetricKey =
  | 'totalTasksCompleted'
  | 'streakLongest';

export type AchievementCategory = 'tasks' | 'streak' | 'finance' | 'gym' | 'student';

export type AchievementCatalogEntry = {
  /** Must match the `id` used by `achievementSync.RULES`. */
  id: string;
  title: string;
  /** Short description shown when locked. */
  description: string;
  /** Bully-tone copy shown when locked. */
  lockedTaunt: string;
  /** Bully-tone copy shown when unlocked (celebratory). */
  unlockTaunt: string;
  /** Icon name from MaterialIcons. */
  icon: string;
  category: AchievementCategory;
  /** Which metric the rule is gated on. */
  metric: AchievementMetricKey;
  /** Target value of `metric` required to unlock. */
  target: number;
};

export const ACHIEVEMENT_CATALOG: readonly AchievementCatalogEntry[] = [
  {
    id: 'tasks_5',
    title: 'First five',
    description: 'Complete 5 tasks total.',
    lockedTaunt: 'Five tasks. Bare minimum. Get to it.',
    unlockTaunt: 'Five logged. Don\u2019t coast now.',
    icon: 'check-circle',
    category: 'tasks',
    metric: 'totalTasksCompleted',
    target: 5,
  },
  {
    id: 'tasks_25',
    title: 'Two-five',
    description: 'Complete 25 tasks total.',
    lockedTaunt: 'Twenty-five tasks. Stop talking. Start checking.',
    unlockTaunt: 'Twenty-five locked in. The system is starting to bend.',
    icon: 'task-alt',
    category: 'tasks',
    metric: 'totalTasksCompleted',
    target: 25,
  },
  {
    id: 'streak_3',
    title: 'Threepeat',
    description: 'Hit a 3-day streak.',
    lockedTaunt: 'Three days in a row. That\u2019s the floor.',
    unlockTaunt: 'Three days clean. Don\u2019t fold tomorrow.',
    icon: 'local-fire-department',
    category: 'streak',
    metric: 'streakLongest',
    target: 3,
  },
  {
    id: 'streak_7',
    title: 'One full week',
    description: 'Hit a 7-day streak.',
    lockedTaunt: 'A full week. Anything less is amateur hour.',
    unlockTaunt: 'Seven straight. Now do it again.',
    icon: 'workspace-premium',
    category: 'streak',
    metric: 'streakLongest',
    target: 7,
  },
] as const;

/** Lookup an entry by id. Returns undefined when missing. */
export function findAchievement(id: string): AchievementCatalogEntry | undefined {
  return ACHIEVEMENT_CATALOG.find((entry) => entry.id === id);
}

/**
 * Pick the metric value for a catalog entry.
 */
export function valueForMetric(
  entry: AchievementCatalogEntry,
  metrics: AchievementMetrics
): number {
  switch (entry.metric) {
    case 'totalTasksCompleted':
      return metrics.totalTasksCompleted;
    case 'streakLongest':
      return metrics.streakLongest;
    default:
      return 0;
  }
}
