/** TODO: Drive sticker/trophy UI from a real achievement catalog. */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

const STICKER_TOTAL = 12;
const TROPHY_TOTAL = 6;

export type AchievementDashboardState = {
  stickerUnlockedCount: number;
  stickerTotal: number;
  trophyUnlockedCount: number;
  trophyTotal: number;
  nextTask: { nextThreshold: number | null };
  nextStreak: { nextThreshold: number | null };
};

export async function loadAchievementDashboardState(): Promise<AchievementDashboardState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.achievementsUnlockedAt);
  let unlockedCount = 0;
  if (raw) {
    try {
      const map = JSON.parse(raw) as Record<string, string>;
      unlockedCount = Object.keys(map).length;
    } catch (error) {
      logger.debug('achievementUiState.loadAchievementDashboardState', error);
      unlockedCount = 0;
    }
  }
  return {
    stickerUnlockedCount: unlockedCount,
    stickerTotal: STICKER_TOTAL,
    trophyUnlockedCount: Math.min(TROPHY_TOTAL, Math.floor(unlockedCount / 4)),
    trophyTotal: TROPHY_TOTAL,
    nextTask: { nextThreshold: unlockedCount < STICKER_TOTAL ? (unlockedCount + 1) * 5 : null },
    nextStreak: { nextThreshold: 7 },
  };
}
