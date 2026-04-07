/**
 * Streak state and persistence. Exposes current/longest streak and refreshes from storage.
 * Call updateFromCompletion when today's completion is known to advance or reset streak.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { StreakStats } from '@/shared/data/mock';
import { getStreak, updateStreakFromCompletion } from '@/features/streaks/services/streakStorage';

export function useStreak(): {
  streak: StreakStats;
  isLoading: boolean;
  refresh: () => Promise<void>;
  /** Update streak based on today's completion; call after tasks change. */
  updateFromCompletion: (completionRate: number, totalTasks: number) => Promise<void>;
} {
  const [streak, setStreak] = useState<StreakStats>({ current: 0, longest: 0, lastCompletedDate: null });
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const data = await getStreak();
    setStreak(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      getStreak().then((data) => {
        if (!cancelled) {
          setStreak(data);
          setIsLoading(false);
        }
      });
      return () => { cancelled = true; };
    }, [])
  );

  const updateFromCompletion = useCallback(
    async (completionRate: number, totalTasks: number) => {
      const { getTodayDateStr } = await import('@/features/dashboard/services/taskStorage');
      const today = getTodayDateStr();
      const next = await updateStreakFromCompletion(today, completionRate, totalTasks);
      setStreak(next);
    },
    []
  );

  return {
    streak,
    isLoading,
    refresh,
    updateFromCompletion,
  };
}
