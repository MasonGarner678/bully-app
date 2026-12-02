import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCompletedWorkoutCountRemote } from '@/services/data/gymService';
import { logger } from '@/shared/services/logger';

const KEY = 'bully_gym_completed_workouts_v1';

export async function getCompletedWorkoutsCount(): Promise<number> {
  try {
    const remote = await getCompletedWorkoutCountRemote();
    await AsyncStorage.setItem(KEY, String(remote));
    return remote;
  } catch (error) {
    logger.warn('gymProgressStorage.getCompletedWorkoutsCount', error);
    const raw = await AsyncStorage.getItem(KEY);
    const n = parseInt(raw ?? '0', 10);
    return Number.isFinite(n) ? n : 0;
  }
}

export async function incrementCompletedWorkoutsCount(): Promise<number> {
  const next = (await getCompletedWorkoutsCount()) + 1;
  await AsyncStorage.setItem(KEY, String(next));
  return next;
}
