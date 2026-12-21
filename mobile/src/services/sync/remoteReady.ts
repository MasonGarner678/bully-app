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
import { ACCOUNT_SWITCH_KEY, hasSeededOtherUser, mergePendingKey, seededKey } from '@/services/sync/seedMarkers';
import { logger } from '@/shared/services/logger';

/**
 * The user id remote reads/writes may use right now, or null for local-only. Non-null only
 * when there is a session, this device has seeded the server for that user, and no merge for
 * that user is pending or unfinished (switch marker from another user, or merge-pending key).
 * While a merge is pending the phone may hold changes the server lacks (e.g. made while signed
 * out), so a remote-first read would overwrite them and a replace-style write would delete
 * the account's other rows. Not cached: the markers change during sign-in and merges.
 *
 * Writes should keep this id and pass it to the remote call, so a write that stalls across an
 * account switch is refused by the server instead of landing in the next account.
 */
export async function getRemoteReadyUserId(): Promise<string | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const values = new Map(
    await AsyncStorage.multiGet([seededKey(userId), mergePendingKey(userId), ACCOUNT_SWITCH_KEY])
  );
  if (values.get(seededKey(userId)) !== 'true') return null;
  if (values.get(mergePendingKey(userId)) === 'true') return null;
  const switchFrom = values.get(ACCOUNT_SWITCH_KEY);
  if (switchFrom != null && switchFrom !== userId) return null;
  return userId;
}

/** True when remote reads/writes are allowed (see getRemoteReadyUserId). */
export async function isRemoteReady(): Promise<boolean> {
  return (await getRemoteReadyUserId()) !== null;
}

/** See seedMarkers.ts. */
export function hasSeededAnotherUser(userId: string): Promise<boolean> {
  return hasSeededOtherUser(userId);
}

export async function markRemoteSeeded(userId: string): Promise<void> {
  await AsyncStorage.setItem(seededKey(userId), 'true');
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
