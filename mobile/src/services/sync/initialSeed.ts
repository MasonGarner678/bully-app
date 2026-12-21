/**
 * One-time upload of this device's local data for the signed-in user.
 * Runs after ensureSession(); until it succeeds, storage modules stay local-only
 * (see remoteReady.ts). Safe to call on every launch: it no-ops once seeded.
 *
 * Merge mode (ADR 0003 §2, option A): when an anonymous user signs in to an EXISTING account,
 * that account's server data must survive. Some pushes replace the server's set (finance via
 * sync_finance_state, study content), so each module first folds the server state into local
 * storage (`mergeRemoteIntoLocal`, local writes only), and only then is the merged state pushed.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  mergeRemoteIntoLocal as mergeFinance,
  pushLocalToRemote as pushFinance,
} from '@/features/finance/services/financeStorage';
import {
  mergeRemoteIntoLocal as mergeGymOs,
  pushLocalToRemote as pushGymOs,
} from '@/features/gym/services/gymOsStorage';
import {
  mergeRemoteIntoLocal as mergeGymProgress,
  pushLocalToRemote as pushGymProgress,
} from '@/features/gym/services/gymProgressStorage';
import {
  mergeRemoteIntoLocal as mergeStreak,
  pushLocalToRemote as pushStreak,
} from '@/features/streaks/services/streakStorage';
import {
  mergeRemoteIntoLocal as mergeDeadlines,
  pushLocalToRemote as pushDeadlines,
} from '@/features/student/services/deadlineStorage';
import {
  mergeRemoteIntoLocal as mergeStudyContent,
  pushLocalToRemote as pushStudyContent,
} from '@/features/student/services/studyContentStorage';
import {
  mergeRemoteIntoLocal as mergeStudyProgress,
  pushLocalToRemote as pushStudyProgress,
} from '@/features/student/services/studyProgressStorage';
import { getSessionUserId } from '@/services/auth/session';
import { closeDataFence, openDataFence } from '@/services/supabase/requestFence';
import {
  clearDirty,
  hasSeededAnotherUser,
  isRemoteReady,
  markRemoteSeeded,
} from '@/services/sync/remoteReady';
import { ACCOUNT_SWITCH_KEY, mergePendingKey } from '@/services/sync/seedMarkers';
import { logger } from '@/shared/services/logger';

// `name` must equal the module's SYNC_MODULE (its dirty-flag key) so clearDirty(name) works.
type Seeder = { name: string; push: () => Promise<void>; merge: () => Promise<void> };

// One entry per storage module that syncs with Supabase; each uploads that module's local state.
// Seeders that insert rows (gymOs logs, deadlines, study sessions) skip rows already on the
// server, so a retry after a partial failure doesn't duplicate.
const SEEDERS: Seeder[] = [
  { name: 'streakStorage', push: pushStreak, merge: mergeStreak },
  { name: 'financeStorage', push: pushFinance, merge: mergeFinance },
  { name: 'gymOsStorage', push: pushGymOs, merge: mergeGymOs },
  { name: 'gymProgressStorage', push: pushGymProgress, merge: mergeGymProgress },
  { name: 'deadlineStorage', push: pushDeadlines, merge: mergeDeadlines },
  { name: 'studyContentStorage', push: pushStudyContent, merge: mergeStudyContent },
  { name: 'studyProgressStorage', push: pushStudyProgress, merge: mergeStudyProgress },
];

/*
 * Persisted per user so a merge request survives a failed attempt or an app restart: a later
 * plain runInitialSeed() (e.g. from AuthBootstrap on next launch) for that user still merges
 * first instead of pushing local state over the existing account's data.
 */

async function isMergePending(userId: string): Promise<boolean> {
  return (await AsyncStorage.getItem(mergePendingKey(userId))) === 'true';
}

async function markMergePendingForCurrentUser(): Promise<void> {
  const userId = await getSessionUserId();
  if (userId) await AsyncStorage.setItem(mergePendingKey(userId), 'true');
}

/** The server refused ids that belong to another user (migration 20261207120000). */
function isIdConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    (error as { message?: unknown }).message === 'sync_id_conflict'
  );
}

type StepResult = 'ok' | 'failed' | 'idConflict';

/**
 * Runs one step for every module in order and stops at the first failure, or as soon as the
 * session no longer belongs to `userId` (never push one user's data with another user's session).
 */
async function runAll(step: 'merge' | 'push', userId: string): Promise<StepResult> {
  for (const seeder of SEEDERS) {
    if ((await getSessionUserId()) !== userId) {
      logger.warn(`initialSeed.${step}.userChanged`);
      return 'failed';
    }
    try {
      await seeder[step]();
    } catch (error) {
      // Stay local-only; we'll retry on next launch.
      logger.warn(`initialSeed.${step}.${seeder.name}`, error);
      return isIdConflict(error) ? 'idConflict' : 'failed';
    }
  }
  return 'ok';
}

/*
 * Device-level marker set BEFORE a sign-in that may switch to another account. The app comes
 * back to the foreground when the Apple/Google sheet or the mail app closes, and AuthBootstrap
 * then runs a plain seed; without this marker that seed could push local state over the
 * existing account before the sign-in flow asks for a merge. Value = the user id before the switch.
 */

/*
 * In-memory lock held for the whole sign-in-to-another-account flow. While it is held, plain
 * (non-merge) seeds are skipped, and beginAccountSwitch() waits for any seed already running,
 * so no push for the OLD user can still be in flight when the session switches to the new one
 * (its RPCs would otherwise run with the new user's JWT and replace that account's data).
 */
let switching = false;

/**
 * Call before signing in to a (possibly) different, existing account; always pair with
 * endAccountSwitch() in a finally block.
 */
export async function beginAccountSwitch(): Promise<void> {
  switching = true;
  await AsyncStorage.setItem(ACCOUNT_SWITCH_KEY, (await getSessionUserId()) ?? 'none');
  const current = running?.promise;
  if (current) {
    try {
      await current;
    } catch (error) {
      logger.warn('initialSeed.beginAccountSwitch.awaitRunning', error);
    }
  }
  // Ordinary storage reads/writes are not seeds: block their data requests and wait for the
  // ones in flight, so none runs with the next account's session (requestFence.ts).
  await closeDataFence();
}

/** Releases the lock; drops the marker when the session did not switch (cancelled / failed). */
export async function endAccountSwitch(): Promise<void> {
  switching = false;
  openDataFence();
  const from = await AsyncStorage.getItem(ACCOUNT_SWITCH_KEY);
  if (from !== null && from === ((await getSessionUserId()) ?? 'none')) {
    await AsyncStorage.removeItem(ACCOUNT_SWITCH_KEY);
  }
}

/** True when the marker says the session now belongs to a different user than before. */
async function switchedAccount(userId: string): Promise<boolean> {
  const from = await AsyncStorage.getItem(ACCOUNT_SWITCH_KEY);
  return from !== null && from !== userId;
}

async function seed(requestedMerge: boolean): Promise<boolean> {
  const userId = await getSessionUserId();
  if (!userId) return false;
  const switched = await switchedAccount(userId);
  // A marker naming the current user is left over from a sign-in that never switched (app
  // killed mid sign-in). It would keep isRemoteReady() false only if it named another user,
  // but drop it so it can't be mistaken for a switch later.
  if (!switching && (await AsyncStorage.getItem(ACCOUNT_SWITCH_KEY)) === userId) {
    await AsyncStorage.removeItem(ACCOUNT_SWITCH_KEY);
  }
  // Already seeded for this user and no switch: nothing to do. After a switch (including
  // signing back in after a lost session), the phone may hold changes made while it had no
  // session; those were never pushed or marked dirty, so merge them in rather than letting
  // the next remote-first read replace them.
  if (!switched && (await isRemoteReady())) return true;
  // Merge instead of a plain push whenever this device's data may belong to someone else's
  // server rows: an explicit request, an account switch, or a device last seeded for another
  // user (e.g. the session was lost and a new anonymous user created; a plain push would then
  // be refused for ids the old user owns, and the old account's data never reach the new one).
  const merge =
    requestedMerge || switched || (await isMergePending(userId)) || (await hasSeededAnotherUser(userId));
  // Persist the merge request BEFORE dropping the switch marker: if the app dies in between,
  // the next launch must still merge, never push this device's state over the account.
  if (merge) await AsyncStorage.setItem(mergePendingKey(userId), 'true');
  if (switched) await AsyncStorage.removeItem(ACCOUNT_SWITCH_KEY);

  if (merge && (await runAll('merge', userId)) !== 'ok') return false;
  const pushed = await runAll('push', userId);
  if (pushed === 'idConflict' && !merge) {
    // Ids already owned by another user: the merge pass gives local-only items fresh ids.
    await AsyncStorage.setItem(mergePendingKey(userId), 'true');
    return seed(true);
  }
  if (pushed !== 'ok') return false;

  if (merge) {
    // Dirty flags are per module, not per user, so any flag still set belongs to the previous
    // (anonymous) user's unsynced writes. Those local changes are now part of the merged state
    // that was just pushed, so nothing is pending; a surviving flag would only trigger a
    // redundant (for deadlines: delete-extras) re-upload. Cleared before marking seeded so no
    // remote-first read can see "seeded + dirty".
    for (const seeder of SEEDERS) await clearDirty(seeder.name);
  }
  await markRemoteSeeded(userId);
  if (merge) await AsyncStorage.removeItem(mergePendingKey(userId));
  logger.info(merge ? 'initialSeed.done.merged' : 'initialSeed.done');
  return true;
}

let running: { promise: Promise<boolean>; merge: boolean } | null = null;

function start(merge: boolean): Promise<boolean> {
  const promise = seed(merge).finally(() => {
    running = null;
  });
  running = { promise, merge };
  return promise;
}

/**
 * A merge was requested while a plain run is in flight: record the request (so the in-flight
 * run merges too if it hasn't reached that point), wait for it, then run our own pass. That pass
 * no-ops if the user is now seeded.
 */
async function mergeAfter(current: Promise<boolean>): Promise<boolean> {
  await markMergePendingForCurrentUser();
  try {
    await current;
  } catch (error) {
    logger.warn('initialSeed.awaitRunningSeed', error);
  }
  return runInitialSeed({ mergeWithRemote: true });
}

/**
 * Returns true when the device is (now) seeded for the current user.
 * `mergeWithRemote`: the user signed in to an existing account; keep its server data and add
 * only local items the server lacks (see the module comment). Concurrent calls share one run,
 * except that a merge request never piggybacks on a plain run (it waits, then runs its own pass).
 */
export function runInitialSeed(options?: { mergeWithRemote?: boolean }): Promise<boolean> {
  const merge = options?.mergeWithRemote === true;
  // During an account switch only the switch flow's own merge seed may run. It runs after the
  // sign-in, with the new session, so it may use the server again (fence opened for it).
  if (switching && !merge) return Promise.resolve(false);
  if (switching) openDataFence();
  if (!running) return start(merge);
  if (running.merge || !merge) return running.promise;
  return mergeAfter(running.promise);
}
