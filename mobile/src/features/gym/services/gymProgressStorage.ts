import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCompletedWorkoutCountRemote } from '@/services/data/gymService';
import { isRemoteReady } from '@/services/sync/remoteReady';
import { STORAGE_KEYS, migrateLegacyKey } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

const KEY = STORAGE_KEYS.gymCompletedWorkouts;

async function readLocalCount(): Promise<number> {
  await migrateLegacyKey(KEY);
  const raw = await AsyncStorage.getItem(KEY);
  const n = parseInt(raw ?? '0', 10);
  return Number.isFinite(n) ? n : 0;
}

export async function getCompletedWorkoutsCount(): Promise<number> {
  if (!(await isRemoteReady())) return readLocalCount();
  try {
    const remote = await getCompletedWorkoutCountRemote();
    await migrateLegacyKey(KEY);
    await AsyncStorage.setItem(KEY, String(remote));
    return remote;
  } catch (error) {
    logger.warn('gymProgressStorage.getCompletedWorkoutsCount', error);
    return readLocalCount();
  }
}

export async function incrementCompletedWorkoutsCount(): Promise<number> {
  const next = (await getCompletedWorkoutsCount()) + 1;
  await migrateLegacyKey(KEY);
  await AsyncStorage.setItem(KEY, String(next));
  return next;
}

/**
 * Seeder hook (see services/sync/initialSeed.ts). There is no remote writer for this counter:
 * the server derives it from `workout_sessions` rows, which gymOsStorage.pushLocalToRemote
 * uploads. Nothing to push here.
 */
export async function pushLocalToRemote(): Promise<void> {
  // Intentionally no upload; see comment above.
}
