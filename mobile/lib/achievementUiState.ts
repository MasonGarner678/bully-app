/**
 * Aggregates metrics, unlock timestamps, and next-milestone progress for the Achievements UI.
 */

import { STICKER_DEFINITIONS, TROPHY_DEFINITIONS } from '@/lib/achievementDefinitions';
import {
  evaluateUnlockedStickerIds,
  evaluateUnlockedTrophyIds,
  nextStreakStickerProgress,
  nextTaskStickerProgress,
  nextTrophyProgress,
} from '@/lib/achievementEngine';
import { collectAchievementMetrics } from '@/lib/achievementMetrics';
import { loadAchievementUnlockTimes } from '@/lib/achievementStorage';
import type { AchievementMetrics, StickerDefinition, TrophyDefinition } from '@/lib/achievementTypes';

export type TrophyRowItem = {
  def: TrophyDefinition;
  unlocked: boolean;
  unlockedAtISO: string | null;
};

export type StickerGridItem = {
  def: StickerDefinition;
  unlocked: boolean;
  unlockedAtISO: string | null;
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
};

export async function loadAchievementDashboardState(): Promise<AchievementDashboardState> {
  const metrics = await collectAchievementMetrics();
  const unlockMap = await loadAchievementUnlockTimes();
  const stickerIdSet = evaluateUnlockedStickerIds(metrics);
  const trophyIdSet = evaluateUnlockedTrophyIds(metrics, stickerIdSet.size);

  const trophyRow = TROPHY_DEFINITIONS.map((def) => ({
    def,
    unlocked: trophyIdSet.has(def.id),
    unlockedAtISO: unlockMap[def.id] ?? null,
  }));

  const stickers = [...STICKER_DEFINITIONS]
    .sort((a, b) => a.sort - b.sort)
    .map((def) => ({
      def,
      unlocked: stickerIdSet.has(def.id),
      unlockedAtISO: unlockMap[def.id] ?? null,
    }));

  const lockedStickers = stickers.filter((s) => !s.unlocked);
  const lockedTrophies = trophyRow.filter((t) => !t.unlocked);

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
  };
}
