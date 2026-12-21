/**
 * Study session progress per calendar day. Used for Student mode focus today and calendar.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import {
  getStudySessionsMap as getStudySessionsMapRemote,
  recordStudySessionRemote,
} from '@/services/data/studentService';
import { flushIfDirty, isDirty, isRemoteReady, markDirty } from '@/services/sync/remoteReady';
import { logger } from '@/shared/services/logger';

// Insert-style writes: a single successful insert never clears the dirty flag;
// only a full pushLocalToRemote (via flushIfDirty) does.
const SYNC_MODULE = 'studyProgressStorage';

export interface DayStudyData {
  sessions: number;
  lastMethodId?: string;
}

export type StudySessionsMap = Record<string, DayStudyData>;

async function readLocalStudySessions(): Promise<StudySessionsMap> {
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

export async function getStudySessions(): Promise<StudySessionsMap> {
  if (!(await isRemoteReady())) return readLocalStudySessions();
  if (!(await flushIfDirty(SYNC_MODULE, pushLocalToRemote))) return readLocalStudySessions();
  try {
    const remote = await getStudySessionsMapRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('studyProgressStorage.getStudySessions', error);
    return readLocalStudySessions();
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
  if (!(await isRemoteReady())) return next;
  try {
    const remote = await recordStudySessionRemote(dateStr, methodId);
    // Don't let the server copy overwrite local changes that haven't synced yet.
    if (await isDirty(SYNC_MODULE)) return next;
    await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('studyProgressStorage.recordStudySession', error);
    await markDirty(SYNC_MODULE);
    return next;
  }
}

/**
 * One-time upload of local study sessions (see services/sync/initialSeed.ts). Throws on failure.
 * The server stores one row per session, so only the per-day shortfall versus the server is
 * inserted; a retried seed after a partial failure doesn't double-count.
 */
export async function pushLocalToRemote(): Promise<void> {
  const local = await readLocalStudySessions();
  const dates = Object.keys(local).filter((d) => local[d].sessions > 0);
  if (dates.length === 0) return;
  const remote = await getStudySessionsMapRemote();
  for (const dateStr of dates) {
    const missing = local[dateStr].sessions - (remote[dateStr]?.sessions ?? 0);
    for (let i = 0; i < missing; i += 1) {
      await recordStudySessionRemote(dateStr, local[dateStr].lastMethodId);
    }
  }
}

/**
 * Signing in to an existing account (see services/sync/initialSeed.ts). Writes local only;
 * throws if the fetch fails. Per day: sessions = max of both (sessions have no id, so a sum
 * could double-count); lastMethodId prefers remote. The push then uploads each day's shortfall.
 */
export async function mergeRemoteIntoLocal(): Promise<void> {
  const remote = await getStudySessionsMapRemote();
  const local = await readLocalStudySessions();
  const merged: StudySessionsMap = { ...local };
  for (const [dateStr, r] of Object.entries(remote)) {
    const l = local[dateStr];
    merged[dateStr] = {
      sessions: Math.max(r.sessions, l?.sessions ?? 0),
      lastMethodId: r.lastMethodId ?? l?.lastMethodId,
    };
  }
  await AsyncStorage.setItem(STORAGE_KEYS.studySessions, JSON.stringify(merged));
}

export function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}
