/** TODO: Full achievement unlock rules + Supabase sync. */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { collectAchievementMetrics } from '@/features/streaks/services/achievementMetrics';
import { getStreak } from '@/features/streaks/services/streakStorage';
import { notifyAchievementProgressChanged } from '@/features/streaks/services/achievementEvents';
import { logger } from '@/shared/services/logger';

const RULES: { id: string; title: string; test: (m: Awaited<ReturnType<typeof collectAchievementMetrics>>) => boolean }[] = [
  { id: 'tasks_5', title: '5 tasks logged', test: (m) => m.totalTasksCompleted >= 5 },
  { id: 'tasks_25', title: '25 tasks logged', test: (m) => m.totalTasksCompleted >= 25 },
  { id: 'streak_3', title: '3-day streak', test: (m) => m.streakLongest >= 3 },
  { id: 'streak_7', title: '7-day streak', test: (m) => m.streakLongest >= 7 },
];

export type AchievementSyncResult = {
  titles: string[];
  unlockTaunt: string | null;
  streakFoldedMessage: string | null;
};

async function loadUnlocked(): Promise<Record<string, string>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.achievementsUnlockedAt);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch (error) {
    logger.debug('achievementSync.loadUnlocked', error);
    return {};
  }
}

export async function runAchievementSync(): Promise<AchievementSyncResult> {
  const [metrics, streak, unlocked] = await Promise.all([
    collectAchievementMetrics(),
    getStreak(),
    loadUnlocked(),
  ]);

  const snapRaw = await AsyncStorage.getItem(STORAGE_KEYS.achievementStreakSnapshot);
  const prevSnap = snapRaw ? Number(snapRaw) : streak.current;
  let streakFoldedMessage: string | null = null;
  if (prevSnap > 0 && streak.current === 0 && streak.lastCompletedDate) {
    streakFoldedMessage = 'Streak folded. Start again today.';
  }
  await AsyncStorage.setItem(STORAGE_KEYS.achievementStreakSnapshot, String(streak.current));

  const now = new Date().toISOString();
  const titles: string[] = [];
  for (const rule of RULES) {
    if (unlocked[rule.id]) continue;
    if (rule.test(metrics)) {
      unlocked[rule.id] = now;
      titles.push(rule.title);
    }
  }
  if (titles.length > 0) {
    await AsyncStorage.setItem(STORAGE_KEYS.achievementsUnlockedAt, JSON.stringify(unlocked));
    notifyAchievementProgressChanged();
  }

  return {
    titles,
    unlockTaunt: titles.length > 0 ? 'Earned. Keep stacking.' : null,
    streakFoldedMessage,
  };
}
