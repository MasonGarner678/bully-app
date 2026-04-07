/**
 * Aggregates metrics, unlock timestamps, and next-milestone progress for the Achievements UI.
 */

import { STICKER_DEFINITIONS, TROPHY_DEFINITIONS } from '@/features/streaks/services/achievementDefinitions';
import {
  NEAR_UNLOCK_RATIO,
  type TrophyProgressDetail,
  computeStickerProgressDetail,
  computeTrophyProgressDetail,
  evaluateUnlockedStickerIds,
  evaluateUnlockedTrophyIds,
  nextStreakStickerProgress,
  nextTaskStickerProgress,
  nextTrophyProgress,
} from '@/features/streaks/services/achievementEngine';
import { collectAchievementMetrics } from '@/features/streaks/services/achievementMetrics';
import { loadAchievementUnlockTimes } from '@/features/streaks/services/achievementStorage';
import { getStreakAtRiskMessage } from '@/features/streaks/services/achievementTone';
import type {
  AchievementCardState,
  AchievementMetrics,
  AchievementProgressDetail,
  StickerDefinition,
  TrophyDefinition,
} from '@/features/streaks/services/achievementTypes';

export type TrophyRowItem = {
  def: TrophyDefinition;
  unlocked: boolean;
  unlockedAtISO: string | null;
  progressDetail: TrophyProgressDetail | null;
  cardState: AchievementCardState;
  nearUnlock: boolean;
};

export type StickerGridItem = {
  def: StickerDefinition;
  unlocked: boolean;
  unlockedAtISO: string | null;
  progressDetail: AchievementProgressDetail | null;
  cardState: AchievementCardState;
  nearUnlock: boolean;
};

export type DailyMicroWins = {
  loggedToday: boolean;
  oneTaskToday: boolean;
  didntQuit: boolean;
};

export type AchievementDashboardState = {
  metrics: AchievementMetrics;
  stickerUnlockedCount: number;
  stickerTotal: number;
  trophyUnlockedCount: number;
  trophyTotal: number;
  trophyRow: TrophyRowItem[];
  stickers: StickerGridItem[];
  lockedStickers: StickerGridItem[];
  lockedTrophies: TrophyRowItem[];
  nextTask: ReturnType<typeof nextTaskStickerProgress>;
  nextStreak: ReturnType<typeof nextStreakStickerProgress>;
  nextTrophy: ReturnType<typeof nextTrophyProgress>;
  dailyMicroWins: DailyMicroWins;
  /** Streak is live but today is not sealed yet — nudge copy */
  streakAtRisk: boolean;
  streakAtRiskMessage: string;
};

function stickerCardState(unlocked: boolean, detail: AchievementProgressDetail | null): AchievementCardState {
  if (unlocked) return 'completed';
  if (detail != null && detail.ratio > 0) return 'in_progress';
  return 'locked';
}

function trophyCardState(unlocked: boolean, detail: TrophyProgressDetail | null): AchievementCardState {
  if (unlocked) return 'completed';
  if (detail != null && detail.ratio > 0) return 'in_progress';
  return 'locked';
}

function computeStreakAtRisk(m: AchievementMetrics): boolean {
  return (
    m.streakCurrent > 0 &&
    m.streakLastFullDayDate !== m.todayDateStr &&
    m.todayTasksTotal > 0 &&
    m.todayCompletionRate < 100
  );
}

export async function loadAchievementDashboardState(): Promise<AchievementDashboardState> {
  const metrics = await collectAchievementMetrics();
  const unlockMap = await loadAchievementUnlockTimes();
  const stickerIdSet = evaluateUnlockedStickerIds(metrics);
  const trophyIdSet = evaluateUnlockedTrophyIds(metrics, stickerIdSet.size);

  const trophyRow: TrophyRowItem[] = TROPHY_DEFINITIONS.map((def) => {
    const unlocked = trophyIdSet.has(def.id);
    const progressDetail = computeTrophyProgressDetail(def, metrics, stickerIdSet.size, unlocked);
    const cardState = trophyCardState(unlocked, progressDetail);
    const nearUnlock = !unlocked && (progressDetail?.ratio ?? 0) >= NEAR_UNLOCK_RATIO;
    return {
      def,
      unlocked,
      unlockedAtISO: unlockMap[def.id] ?? null,
      progressDetail,
      cardState,
      nearUnlock,
    };
  });

  const stickers: StickerGridItem[] = [...STICKER_DEFINITIONS]
    .sort((a, b) => a.sort - b.sort)
    .map((def) => {
      const unlocked = stickerIdSet.has(def.id);
      const progressDetail = computeStickerProgressDetail(def, metrics, unlocked);
      const cardState = stickerCardState(unlocked, progressDetail);
      const nearUnlock = !unlocked && (progressDetail?.ratio ?? 0) >= NEAR_UNLOCK_RATIO;
      return {
        def,
        unlocked,
        unlockedAtISO: unlockMap[def.id] ?? null,
        progressDetail,
        cardState,
        nearUnlock,
      };
    });

  const lockedStickers = stickers.filter((s) => !s.unlocked);
  const lockedTrophies = trophyRow.filter((t) => !t.unlocked);

  const streakAtRisk = computeStreakAtRisk(metrics);

  return {
    metrics,
    stickerUnlockedCount: stickerIdSet.size,
    stickerTotal: STICKER_DEFINITIONS.length,
    trophyUnlockedCount: trophyIdSet.size,
    trophyTotal: TROPHY_DEFINITIONS.length,
    trophyRow,
    stickers,
    lockedStickers,
    lockedTrophies,
    nextTask: nextTaskStickerProgress(metrics),
    nextStreak: nextStreakStickerProgress(metrics),
    nextTrophy: nextTrophyProgress(metrics, stickerIdSet.size),
    dailyMicroWins: {
      loggedToday: metrics.checkedInToday,
      oneTaskToday: metrics.tasksCompletedToday >= 1,
      didntQuit: metrics.streakCurrent > 0 && metrics.tasksCompletedToday >= 1,
    },
    streakAtRisk,
    streakAtRiskMessage: getStreakAtRiskMessage(),
  };
}
