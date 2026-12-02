import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { CustomStudySet } from '@/features/student/types/studyContent';
import {
  loadCustomStudySetsRemote,
  saveCustomStudySetsRemote,
} from '@/services/data/studentService';
import { clearDirty, flushIfDirty, isRemoteReady, markDirty } from '@/services/sync/remoteReady';
import { logger } from '@/shared/services/logger';

const SYNC_MODULE = 'studyContentStorage';

function isValidSet(x: unknown): x is CustomStudySet {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.title !== 'string') return false;
  if (
    o.mode !== 'flashcards' &&
    o.mode !== 'quiz' &&
    o.mode !== 'guide' &&
    o.mode !== 'custom'
  ) {
    return false;
  }
  if (typeof o.createdAt !== 'string' || typeof o.updatedAt !== 'string') return false;
  const masteryOk =
    o.masteryLevel === undefined ||
    (typeof o.masteryLevel === 'string' &&
      ['not_started', 'in_progress', 'reviewed', 'strong'].includes(o.masteryLevel as string));
  if (!masteryOk) return false;
  if (o.lastStudiedAt !== undefined && typeof o.lastStudiedAt !== 'string') return false;
  if (o.sessionCount !== undefined && (typeof o.sessionCount !== 'number' || o.sessionCount < 0)) {
    return false;
  }
  return true;
}

async function readLocalCustomStudySets(): Promise<CustomStudySet[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.studyContentCustom);
  if (raw == null) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSet);
  } catch (err) {
    logger.debug('studyContentStorage.loadCustomStudySets.parseCache', err);
    return [];
  }
}

export async function loadCustomStudySets(): Promise<CustomStudySet[]> {
  if (!(await isRemoteReady())) return readLocalCustomStudySets();
  // Unsynced local changes: replace the server copy with local (even an empty list).
  const flushed = await flushIfDirty(SYNC_MODULE, async () =>
    saveCustomStudySetsRemote(await readLocalCustomStudySets())
  );
  if (!flushed) return readLocalCustomStudySets();
  try {
    const remote = await loadCustomStudySetsRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.studyContentCustom, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('studyContentStorage.loadCustomStudySets', error);
    return readLocalCustomStudySets();
  }
}

export async function saveCustomStudySets(items: CustomStudySet[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.studyContentCustom, JSON.stringify(items));
  if (!(await isRemoteReady())) return;
  try {
    await saveCustomStudySetsRemote(items);
    await clearDirty(SYNC_MODULE);
  } catch (error) {
    logger.warn('studyContentStorage.saveCustomStudySets', error);
    await markDirty(SYNC_MODULE);
    // local cache remains available offline
  }
}

/** One-time upload of local study sets (see services/sync/initialSeed.ts). Throws on failure. */
export async function pushLocalToRemote(): Promise<void> {
  const local = await readLocalCustomStudySets();
  if (local.length === 0) return;
  await saveCustomStudySetsRemote(local);
}
