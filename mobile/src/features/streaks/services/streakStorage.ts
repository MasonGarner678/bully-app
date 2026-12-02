/**
 * Streak persistence. Tracks current streak, longest streak, and last completed date.
 * Structure supports optional groupId for future group accountability.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StreakStats } from '@/shared/data/mock';
import { notifyAchievementProgressChanged } from '@/features/streaks/services/achievementEvents';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { getStreak as getRemoteStreak, upsertStreak } from '@/services/data/userService';
import { logger } from '@/shared/services/logger';

const DEFAULT_STREAK: StreakStats = {
  current: 0,
  longest: 0,
  lastCompletedDate: null,
};

export async function getStreak(): Promise<StreakStats> {
  try {
    const remote = await getRemoteStreak('discipline');
    await AsyncStorage.setItem(STORAGE_KEYS.streak, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('streakStorage.getStreak', error);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.streak);
    if (raw == null) return { ...DEFAULT_STREAK };
    try {
      const parsed = JSON.parse(raw) as StreakStats;
      return {
        current: typeof parsed.current === 'number' ? parsed.current : 0,
        longest: typeof parsed.longest === 'number' ? parsed.longest : 0,
        lastCompletedDate: parsed.lastCompletedDate ?? null,
        groupId: parsed.groupId,
      };
    } catch (err) {
      logger.debug('streakStorage.getStreak.parseCache', err);
      return { ...DEFAULT_STREAK };
    }
  }
}

export async function setStreak(stats: StreakStats): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.streak, JSON.stringify(stats));
  try {
    await upsertStreak('discipline', stats);
  } catch (error) {
    logger.warn('streakStorage.setStreak', error);
    // local cache remains available offline
  }
  notifyAchievementProgressChanged();
}

/** Call when today's completion is known. Updates streak and persists. Only runs once per calendar day. */
export async function updateStreakFromCompletion(
  todayDateStr: string,
  completionRate: number,
  totalTasks: number
): Promise<StreakStats> {
  const updatedKey = `${STORAGE_KEYS.streak}_updated`;
  const lastUpdated = await AsyncStorage.getItem(updatedKey);
  if (lastUpdated === todayDateStr) return getStreak();

  const prev = await getStreak();
  const fullDay = totalTasks > 0 && completionRate >= 100;
  let next: StreakStats = { ...prev };

  if (fullDay) {
    next.current = prev.current + 1;
    next.longest = Math.max(prev.longest, next.current);
    next.lastCompletedDate = todayDateStr;
  } else {
    next.current = 0;
  }

  await setStreak(next);
  await AsyncStorage.setItem(updatedKey, todayDateStr);
  return next;
}
