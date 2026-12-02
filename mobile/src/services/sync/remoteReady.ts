/**
 * Gate between local-only data and Supabase sync.
 *
 * Problem this solves: storage modules read "remote first, then cache". For a freshly
 * signed-in user the remote copy is empty, so a remote-first read would overwrite the
 * data already on the phone. Until this device has pushed its local data for the current
 * user once ("seeded"), every storage module must read and write locally only.
 *
 * Contract for `*Storage.ts` modules:
 *   - Reads:  if (!(await isRemoteReady())) -> local only. Otherwise remote-first as before.
 *   - Writes: always write local; write remote only when isRemoteReady().
 *   - Export a `pushLocalToRemote()` that uploads the current local state; it is called
 *     once per user by `runInitialSeed()` (see initialSeed.ts) and must throw on failure.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSessionUserId } from '@/services/auth/session';
import { logger } from '@/shared/services/logger';

const SEEDED_PREFIX = '@bully/remoteSeededV1:';

let cached: { userId: string; ready: boolean } | null = null;

function seededKey(userId: string): string {
  return `${SEEDED_PREFIX}${userId}`;
}

/** True when there is a session AND this device has seeded the server for that user. */
export async function isRemoteReady(): Promise<boolean> {
  const userId = await getSessionUserId();
  if (!userId) return false;
  if (cached?.userId === userId) return cached.ready;
  const ready = (await AsyncStorage.getItem(seededKey(userId))) === 'true';
  cached = { userId, ready };
  return ready;
}

export async function markRemoteSeeded(userId: string): Promise<void> {
  await AsyncStorage.setItem(seededKey(userId), 'true');
  cached = { userId, ready: true };
}

/*
 * Per-module "dirty" flag: set when a remote write failed while remote was ready, so the
 * local copy has changes the server doesn't. While dirty, a module must not let a
 * remote-first read overwrite local; it first re-uploads local state (flushIfDirty).
 */
const DIRTY_PREFIX = '@bully/syncDirtyV1:';

export async function markDirty(module: string): Promise<void> {
  await AsyncStorage.setItem(`${DIRTY_PREFIX}${module}`, 'true');
}

export async function clearDirty(module: string): Promise<void> {
  await AsyncStorage.removeItem(`${DIRTY_PREFIX}${module}`);
}

export async function isDirty(module: string): Promise<boolean> {
  return (await AsyncStorage.getItem(`${DIRTY_PREFIX}${module}`)) === 'true';
}

/**
 * Call before a remote-first read (when isRemoteReady()). Returns true when the read may use
 * remote data: the module wasn't dirty, or `push` re-uploaded local state and the flag was
 * cleared. Returns false when the push failed; the caller must then return local data.
 */
export async function flushIfDirty(module: string, push: () => Promise<void>): Promise<boolean> {
  if (!(await isDirty(module))) return true;
  try {
    await push();
    await clearDirty(module);
    return true;
  } catch (error) {
    logger.warn(`remoteReady.flushIfDirty.${module}`, error);
    return false;
  }
}
