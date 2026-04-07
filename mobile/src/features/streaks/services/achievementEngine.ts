/**
 * Pure rules: which stickers/trophies are unlocked for a metrics snapshot.
 */

import type {
  AchievementMetrics,
  AchievementProgressDetail,
  StickerDefinition,
  TrophyDefinition,
} from '@/features/streaks/services/achievementTypes';
import { STICKER_DEFINITIONS, TROPHY_DEFINITIONS } from '@/features/streaks/services/achievementDefinitions';

export const NEAR_UNLOCK_RATIO = 0.7;

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

export function isStickerUnlocked(def: StickerDefinition, m: AchievementMetrics): boolean {
  if (def.minTotalTasks != null && m.totalTasksCompleted < def.minTotalTasks) return false;
  if (def.minStreakLongest != null && m.streakLongest < def.minStreakLongest) return false;
  if (def.minModeTasks != null) {
    const c = m.completedByMode[def.minModeTasks.mode];
    if (c < def.minModeTasks.count) return false;
  }
  if (def.minCheckIns != null && m.totalCheckIns < def.minCheckIns) return false;
  if (def.minDisciplinePeak != null && m.disciplineScorePeak < def.minDisciplinePeak) return false;
  if (def.minModeActiveDaysRolling7 != null) {
    const { mode, minDays } = def.minModeActiveDaysRolling7;
    if (m.modeActiveDaysRolling7[mode] < minDays) return false;
  }
  if (def.minFinanceNoOverspendStreak != null && m.financeNoOverspendStreak < def.minFinanceNoOverspendStreak) {
    return false;
  }
  if (def.minSchoolConsecutiveDays != null && m.schoolConsecutiveDays < def.minSchoolConsecutiveDays) return false;
  return true;
}

export function isTrophyUnlocked(
  def: TrophyDefinition,
  m: AchievementMetrics,
  unlockedStickerCount: number
): boolean {
  if (def.minStickersUnlocked != null && unlockedStickerCount < def.minStickersUnlocked) return false;
  if (def.requiresLongestStreak != null && m.streakLongest < def.requiresLongestStreak) return false;
  if (def.requiresTotalTasks != null && m.totalTasksCompleted < def.requiresTotalTasks) return false;
  if (def.requiresTriMode) {
    if (
      m.completedByMode.gym < 1 ||
      m.completedByMode.school < 1 ||
      m.completedByMode.money < 1
    ) {
      return false;
    }
  }
  if (def.requiresMinPerMode != null) {
    const n = def.requiresMinPerMode;
    if (
      m.completedByMode.gym < n ||
      m.completedByMode.school < n ||
      m.completedByMode.money < n
    ) {
      return false;
    }
  }
  return true;
}

export function evaluateUnlockedStickerIds(metrics: AchievementMetrics): Set<string> {
  const set = new Set<string>();
  for (const def of STICKER_DEFINITIONS) {
    if (isStickerUnlocked(def, metrics)) set.add(def.id);
  }
  return set;
}

export function evaluateUnlockedTrophyIds(
  metrics: AchievementMetrics,
  unlockedStickerCount: number
): Set<string> {
  const set = new Set<string>();
  for (const def of TROPHY_DEFINITIONS) {
    if (isTrophyUnlocked(def, metrics, unlockedStickerCount)) set.add(def.id);
  }
  return set;
}

/** Next task-count sticker progress 0–1 */
export function nextTaskStickerProgress(m: AchievementMetrics): {
  nextThreshold: number | null;
  progress: number;
} {
  const thresholds = STICKER_DEFINITIONS.filter((s) => s.minTotalTasks != null).map((s) => s.minTotalTasks!);
  const sorted = [...new Set(thresholds)].sort((a, b) => a - b);
  const next = sorted.find((t) => m.totalTasksCompleted < t);
  if (next == null) return { nextThreshold: null, progress: 1 };
  const prev = sorted.filter((t) => t < next).pop() ?? 0;
  const span = next - prev;
  const p = span <= 0 ? 1 : Math.min(1, Math.max(0, (m.totalTasksCompleted - prev) / span));
  return { nextThreshold: next, progress: p };
}

/** Next streak sticker progress */
export function nextStreakStickerProgress(m: AchievementMetrics): {
  nextThreshold: number | null;
  progress: number;
} {
  const thresholds = STICKER_DEFINITIONS.filter((s) => s.minStreakLongest != null).map(
    (s) => s.minStreakLongest!
  );
  const sorted = [...new Set(thresholds)].sort((a, b) => a - b);
  const next = sorted.find((t) => m.streakLongest < t);
  if (next == null) return { nextThreshold: null, progress: 1 };
  const prev = sorted.filter((t) => t < next).pop() ?? 0;
  const span = next - prev;
  const p = span <= 0 ? 1 : Math.min(1, Math.max(0, (m.streakLongest - prev) / span));
  return { nextThreshold: next, progress: p };
}

export function nextTrophyProgress(
  metrics: AchievementMetrics,
  unlockedStickerCount: number
): { def: TrophyDefinition | null; progress: number } {
  const locked = TROPHY_DEFINITIONS.filter(
    (t) => !isTrophyUnlocked(t, metrics, unlockedStickerCount)
  ).sort((a, b) => a.sort - b.sort);
  const next = locked[0];
  if (!next) return { def: null, progress: 1 };
  const detail = computeTrophyProgressDetail(next, metrics, unlockedStickerCount, false);
  return { def: next, progress: detail?.ratio ?? 0 };
}

/** Progress toward a single sticker when locked (null if not quantifiable). */
export function computeStickerProgressDetail(
  def: StickerDefinition,
  m: AchievementMetrics,
  unlocked: boolean
): AchievementProgressDetail | null {
  if (unlocked) return null;

  if (def.minTotalTasks != null) {
    const target = def.minTotalTasks;
    return {
      current: Math.min(m.totalTasksCompleted, target),
      target,
      unitLabel: 'tasks',
      ratio: clamp01(m.totalTasksCompleted / target),
    };
  }
  if (def.minStreakLongest != null) {
    const target = def.minStreakLongest;
    return {
      current: Math.min(m.streakLongest, target),
      target,
      unitLabel: 'days',
      ratio: clamp01(m.streakLongest / target),
    };
  }
  if (def.minModeTasks != null) {
    const target = def.minModeTasks.count;
    const cur = m.completedByMode[def.minModeTasks.mode];
    return {
      current: Math.min(cur, target),
      target,
      unitLabel: 'tasks',
      ratio: clamp01(cur / target),
    };
  }
  if (def.minCheckIns != null) {
    const target = def.minCheckIns;
    return {
      current: Math.min(m.totalCheckIns, target),
      target,
      unitLabel: 'check-ins',
      ratio: clamp01(m.totalCheckIns / target),
    };
  }
  if (def.minDisciplinePeak != null) {
    const target = def.minDisciplinePeak;
    return {
      current: Math.min(m.disciplineScorePeak, target),
      target,
      unitLabel: 'score',
      ratio: clamp01(m.disciplineScorePeak / target),
    };
  }
  if (def.minModeActiveDaysRolling7 != null) {
    const { mode, minDays } = def.minModeActiveDaysRolling7;
    const cur = m.modeActiveDaysRolling7[mode];
    return {
      current: Math.min(cur, minDays),
      target: minDays,
      unitLabel: 'days',
      ratio: clamp01(cur / minDays),
    };
  }
  if (def.minFinanceNoOverspendStreak != null) {
    const target = def.minFinanceNoOverspendStreak;
    const cur = m.financeNoOverspendStreak;
    return {
      current: Math.min(cur, target),
      target,
      unitLabel: 'days',
      ratio: clamp01(cur / target),
    };
  }
  if (def.minSchoolConsecutiveDays != null) {
    const target = def.minSchoolConsecutiveDays;
    const cur = m.schoolConsecutiveDays;
    return {
      current: Math.min(cur, target),
      target,
      unitLabel: 'days',
      ratio: clamp01(cur / target),
    };
  }
  return null;
}

export type TrophyProgressDetail = {
  ratio: number;
  /** Shown under the trophy progress bar */
  caption: string;
};

export function computeTrophyProgressDetail(
  def: TrophyDefinition,
  m: AchievementMetrics,
  unlockedStickerCount: number,
  unlocked: boolean
): TrophyProgressDetail | null {
  if (unlocked) return null;

  if (def.minStickersUnlocked != null) {
    const target = def.minStickersUnlocked;
    const cur = unlockedStickerCount;
    return {
      ratio: clamp01(cur / target),
      caption: `Unlock ${cur}/${target} stickers`,
    };
  }
  if (def.requiresLongestStreak != null && def.requiresTotalTasks != null) {
    const rs = def.requiresLongestStreak;
    const rt = def.requiresTotalTasks;
    const r1 = clamp01(m.streakLongest / rs);
    const r2 = clamp01(m.totalTasksCompleted / rt);
    return {
      ratio: Math.min(r1, r2),
      caption: `${Math.min(m.streakLongest, rs)}/${rs}d best · ${Math.min(m.totalTasksCompleted, rt)}/${rt} tasks`,
    };
  }
  if (def.requiresMinPerMode != null) {
    const n = def.requiresMinPerMode;
    const g = m.completedByMode.gym;
    const s = m.completedByMode.school;
    const mo = m.completedByMode.money;
    const r = Math.min(clamp01(g / n), clamp01(s / n), clamp01(mo / n));
    return {
      ratio: r,
      caption: `Gym ${Math.min(g, n)}/${n} · Study ${Math.min(s, n)}/${n} · Money ${Math.min(mo, n)}/${n}`,
    };
  }
  if (def.requiresTriMode) {
    const modesHit =
      (m.completedByMode.gym >= 1 ? 1 : 0) +
      (m.completedByMode.school >= 1 ? 1 : 0) +
      (m.completedByMode.money >= 1 ? 1 : 0);
    return {
      ratio: modesHit / 3,
      caption: `${modesHit}/3 modes touched`,
    };
  }
  return null;
}
