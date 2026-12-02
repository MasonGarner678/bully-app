/** TODO: Expand metrics when achievement catalog is wired to Supabase. */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { getStreak } from '@/features/streaks/services/streakStorage';
import { logger } from '@/shared/services/logger';

export type AchievementMetrics = {
  totalTasksCompleted: number;
  streakLongest: number;
};

async function countCompletedTasks(): Promise<number> {
  const keys = await AsyncStorage.getAllKeys();
  const taskKeys = keys.filter((k) => k.startsWith(STORAGE_KEYS.tasksPrefix));
  let completed = 0;
  for (const key of taskKeys) {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) continue;
    try {
      const tasks = JSON.parse(raw) as { completed?: boolean }[];
      if (Array.isArray(tasks)) {
        completed += tasks.filter((t) => t.completed).length;
      }
    } catch (error) {
      logger.debug('achievementMetrics.countCompletedTasks', error);
      /* skip corrupt day */
    }
  }
  return completed;
}

export async function collectAchievementMetrics(): Promise<AchievementMetrics> {
  const [totalTasksCompleted, streak] = await Promise.all([countCompletedTasks(), getStreak()]);
  return {
    totalTasksCompleted,
    streakLongest: streak.longest,
  };
}
