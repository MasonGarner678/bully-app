import { useState, useEffect, useCallback } from 'react';
import {
  getStreakForMode,
  resetStreakForMode,
  logStudySessionAndUpdateStreak,
  logWorkoutAndUpdateStreak,
} from '@/services/streakService';
import type { ModeType } from '@/types/modeTypes';

type StreakMode = 'student' | 'gym';

export function useStreaks(userId: string | null) {
  const [studentStreak, setStudentStreak] = useState<{
    current: number;
    lastCompletedDate: string | null;
    shouldReset: boolean;
  }>({ current: 0, lastCompletedDate: null, shouldReset: false });
  const [gymStreak, setGymStreak] = useState<{
    current: number;
    lastCompletedDate: string | null;
    shouldReset: boolean;
  }>({ current: 0, lastCompletedDate: null, shouldReset: false });
  const [loading, setLoading] = useState(false);

  const fetchStreaks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [student, gym] = await Promise.all([
        getStreakForMode(userId, 'student'),
        getStreakForMode(userId, 'gym'),
      ]);
      setStudentStreak(student);
      setGymStreak(gym);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchStreaks();
  }, [fetchStreaks]);

  const logStudy = useCallback(
    async (subject: string, duration_minutes: number, session_date: string) => {
      if (!userId) return null;
      const result = await logStudySessionAndUpdateStreak(
        userId,
        subject,
        duration_minutes,
        session_date
      );
      await fetchStreaks();
      return result;
    },
    [userId, fetchStreaks]
  );

  const logWorkout = useCallback(
    async (workout_name: string, workout_date: string, notes?: string) => {
      if (!userId) return null;
      const result = await logWorkoutAndUpdateStreak(
        userId,
        workout_name,
        workout_date,
        notes
      );
      await fetchStreaks();
      return result;
    },
    [userId, fetchStreaks]
  );

  const resetStudentStreak = useCallback(async () => {
    if (!userId) return;
    await resetStreakForMode(userId, 'student');
    await fetchStreaks();
  }, [userId, fetchStreaks]);

  const resetGymStreak = useCallback(async () => {
    if (!userId) return;
    await resetStreakForMode(userId, 'gym');
    await fetchStreaks();
  }, [userId, fetchStreaks]);

  return {
    studentStreak,
    gymStreak,
    loading,
    fetchStreaks,
    logStudy,
    logWorkout,
    resetStudentStreak,
    resetGymStreak,
  };
}
