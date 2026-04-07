import { collectAchievementMetrics } from '@/features/streaks/services/achievementMetrics';
import { evaluateUnlockedStickerIds, evaluateUnlockedTrophyIds } from '@/features/streaks/services/achievementEngine';
import {
  mergeEligibleUnlocks,
  loadAchievementStreakSnapshot,
  saveAchievementStreakSnapshot,
} from '@/features/streaks/services/achievementStorage';
import { getAchievementLabel } from '@/features/streaks/services/achievementDefinitions';
import { getStreakFoldedMessage, pickUnlockTaunt } from '@/features/streaks/services/achievementTone';

export type AchievementSyncResult = {
  newIds: string[];
  titles: string[];
  /** Playful line under the unlock headline */
  unlockTaunt: string | null;
  /** Shown when streak dropped from ≥1 to 0 since last snapshot */
  streakFoldedMessage: string | null;
};

export async function runAchievementSync(): Promise<AchievementSyncResult> {
  const metrics = await collectAchievementMetrics();
  const prevSnap = await loadAchievementStreakSnapshot();
  const nowStreak = metrics.streakCurrent;

  let streakFoldedMessage: string | null = null;
  if (prevSnap != null && prevSnap >= 1 && nowStreak === 0) {
    streakFoldedMessage = getStreakFoldedMessage();
  }

  const stickerIds = evaluateUnlockedStickerIds(metrics);
  const trophyIds = evaluateUnlockedTrophyIds(metrics, stickerIds.size);
  const allEligible = [...stickerIds, ...trophyIds];
  const newIds = await mergeEligibleUnlocks(allEligible);

  await saveAchievementStreakSnapshot(nowStreak);

  const unlockTaunt = newIds.length > 0 ? pickUnlockTaunt() : null;
  const titles = newIds.map(getAchievementLabel);
  return { newIds, titles, unlockTaunt, streakFoldedMessage };
}
