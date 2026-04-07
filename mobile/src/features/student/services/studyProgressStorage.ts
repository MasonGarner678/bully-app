/**
 * Study session progress per calendar day. Used for Student mode focus today and calendar.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';

export interface DayStudyData {
  sessions: number;
  lastMethodId?: string;
}

export type StudySessionsMap = Record<string, DayStudyData>;

export async function getStudySessions(): Promise<StudySessionsMap> {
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
  } catch {
    return {};
  }
}

export async function recordStudySession(
  dateStr: string,
  methodId?: string
): Promise<StudySessionsMap> {
  const map = await getStudySessions();
  const existing = map[dateStr] ?? { sessions: 0 };
  map[dateStr] = {
    sessions: existing.sessions + 1,
    lastMethodId: methodId ?? existing.lastMethodId,
  };
  await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(map));
  return map;
}

export function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}
