/**
 * Study session progress for Student mode. Persists sessions per day.
 * Used for Focus Today in hero and Study Calendar.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  getStudySessions,
  recordStudySession,
  getTodayDateStr,
  type DayStudyData,
  type StudySessionsMap,
} from '@/features/student/services/studyProgressStorage';

export function useStudyProgress(): {
  sessionsToday: number;
  sessionsByDate: StudySessionsMap;
  isLoading: boolean;
  /** Call when a focus block completes. Optionally pass method id for calendar. */
  recordSession: (methodId?: string) => Promise<void>;
  getSessionsForDate: (date: Date) => DayStudyData;
  refresh: () => Promise<void>;
} {
  const [sessionsByDate, setSessionsByDate] = useState<StudySessionsMap>({});
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const map = await getStudySessions();
    setSessionsByDate(map);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      getStudySessions().then((map) => {
        if (!cancelled) {
          setSessionsByDate(map);
          setIsLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const recordSession = useCallback(async (methodId?: string) => {
    const today = getTodayDateStr();
    const next = await recordStudySession(today, methodId);
    setSessionsByDate(next);
  }, []);

  const getSessionsForDate = useCallback(
    (date: Date): DayStudyData => {
      const key = date.toISOString().slice(0, 10);
      return sessionsByDate[key] ?? { sessions: 0 };
    },
    [sessionsByDate]
  );

  const todayStr = getTodayDateStr();
  const sessionsToday = sessionsByDate[todayStr]?.sessions ?? 0;

  return {
    sessionsToday,
    sessionsByDate,
    isLoading,
    recordSession,
    getSessionsForDate,
    refresh,
  };
}
