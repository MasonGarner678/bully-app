/**
 * Study session progress per calendar day. Used for Student mode focus today and calendar.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import {
  getStudySessionsMap as getStudySessionsMapRemote,
  recordStudySessionRemote,
} from '@/services/data/studentService';
import { logger } from '@/shared/services/logger';

export interface DayStudyData {
  sessions: number;
  lastMethodId?: string;
}

export type StudySessionsMap = Record<string, DayStudyData>;

export async function getStudySessions(): Promise<StudySessionsMap> {
  try {
    const remote = await getStudySessionsMapRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('studyProgressStorage.getStudySessions', error);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.studySessions);
    if (raw == null) return {};
    try {
      const parsed = JSON.parse(raw) as Record<string, { sessions?: number; lastMethodId?: string }>;
      const out: StudySessionsMap = {};
      for (const [date, data] of Object.entries(parsed)) {
        out[date] = {
          sessions: typeof data.sessions === 'number' ? data.sessions : 0,
          lastMethodId: data.lastMethodId,
        };
      }
      return out;
    } catch (err) {
      logger.debug('studyProgressStorage.getStudySessions.parseCache', err);
      return {};
    }
  }
}

export async function recordStudySession(
  dateStr: string,
  methodId?: string
): Promise<StudySessionsMap> {
  const current = await getStudySessions();
  const existing = current[dateStr] ?? { sessions: 0 };
  const next = {
    ...current,
    [dateStr]: {
      sessions: existing.sessions + 1,
      lastMethodId: methodId ?? existing.lastMethodId,
    },
  };
  await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(next));
  try {
    const remote = await recordStudySessionRemote(dateStr, methodId);
    await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('studyProgressStorage.recordStudySession', error);
    return next;
  }
}

export function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}
