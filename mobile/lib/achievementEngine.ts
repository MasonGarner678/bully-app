/**
 * Pure rules: which stickers/trophies are unlocked for a metrics snapshot.
 */

import type { AchievementMetrics, StickerDefinition, TrophyDefinition } from '@/lib/achievementTypes';
import { STICKER_DEFINITIONS, TROPHY_DEFINITIONS } from '@/lib/achievementDefinitions';

export function isStickerUnlocked(def: StickerDefinition, m: AchievementMetrics): boolean {
  if (def.minTotalTasks != null && m.totalTasksCompleted < def.minTotalTasks) return false;
  if (def.minStreakLongest != null && m.streakLongest < def.minStreakLongest) return false;
  if (def.minModeTasks != null) {
    const c = m.completedByMode[def.minModeTasks.mode];
    if (c < def.minModeTasks.count) return false;
  }
  if (def.minCheckIns != null && m.totalCheckIns < def.minCheckIns) return false;
  if (def.minDisciplinePeak != null && m.disciplineScorePeak < def.minDisciplinePeak) return false;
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
  if (next.minStickersUnlocked != null) {
    const need = next.minStickersUnlocked;
    const p = Math.min(1, unlockedStickerCount / need);
    return { def: next, progress: p };
  }
  return { def: next, progress: 0 };
}
