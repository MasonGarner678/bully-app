import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GymWorkout } from '@/features/gym/data/gymWorkouts';
import type { WorkoutAdjustment } from '@/features/gym/services/gymAdaptive';
import {
  appendSessionLogRemote,
  loadExercisePerformancesRemote,
  loadSessionLogsRemote,
  loadWorkoutAdjustmentsRemote,
  saveExercisePerformancesRemote,
  saveWorkoutAdjustmentsRemote,
} from '@/services/data/gymService';
import { logger } from '@/shared/services/logger';

const KEY_PERF = 'bully_gym_os_perf_v1';
const KEY_ADJ = 'bully_gym_os_adj_v1';
const KEY_LOG = 'bully_gym_os_log_v1';
const KEY_ACTIVE = 'bully_gym_os_active_v1';

export type ExercisePerformanceRecord = {
  lastWeight: number | null;
  lastReps: number | null;
  bestWeight: number | null;
  bestReps: number | null;
  lastUpdated: string;
};

export type SessionLogEntry = {
  date: string;
  workoutId: string;
  workoutName?: string;
  outcome: 'completed' | 'abandoned';
  durationSec: number;
  volume: number;
};

export type PersistedActiveSession = {
  workout: GymWorkout;
  sessionExerciseCompleted: boolean[];
  sessionSetsDone: number[];
  exerciseWeightsKg: (number | null)[];
  startedAt: string;
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    logger.warn('gymOsStorage.readJson', error);
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function loadExercisePerformances(): Promise<Record<string, ExercisePerformanceRecord>> {
  try {
    const remote = await loadExercisePerformancesRemote();
    await writeJson(KEY_PERF, remote);
    return remote;
  } catch (error) {
    logger.warn('gymOsStorage.loadExercisePerformances', error);
    return readJson(KEY_PERF, {});
  }
}

export async function saveExercisePerformances(
  map: Record<string, ExercisePerformanceRecord>
): Promise<void> {
  await writeJson(KEY_PERF, map);
  try {
    await saveExercisePerformancesRemote(map);
  } catch (error) {
    logger.warn('gymOsStorage.saveExercisePerformances', error);
    // local cache remains available offline
  }
}

export async function loadWorkoutAdjustments(): Promise<Record<string, WorkoutAdjustment>> {
  try {
    const remote = await loadWorkoutAdjustmentsRemote();
    await writeJson(KEY_ADJ, remote);
    return remote;
  } catch (error) {
    logger.warn('gymOsStorage.loadWorkoutAdjustments', error);
    return readJson(KEY_ADJ, {});
  }
}

export async function saveWorkoutAdjustments(
  map: Record<string, WorkoutAdjustment>
): Promise<void> {
  await writeJson(KEY_ADJ, map);
  try {
    await saveWorkoutAdjustmentsRemote(map);
  } catch (error) {
    logger.warn('gymOsStorage.saveWorkoutAdjustments', error);
    // local cache remains available offline
  }
}

export async function loadSessionLogs(): Promise<SessionLogEntry[]> {
  try {
    const remote = await loadSessionLogsRemote();
    await writeJson(KEY_LOG, remote);
    return remote;
  } catch (error) {
    logger.warn('gymOsStorage.loadSessionLogs', error);
    const list = await readJson<SessionLogEntry[]>(KEY_LOG, []);
    return Array.isArray(list) ? list.slice(-120) : [];
  }
}

export async function appendSessionLog(entry: SessionLogEntry): Promise<void> {
  const cur = await loadSessionLogs();
  cur.push(entry);
  await writeJson(KEY_LOG, cur.slice(-120));
  try {
    await appendSessionLogRemote(entry);
  } catch (error) {
    logger.warn('gymOsStorage.appendSessionLog', error);
    // local cache remains available offline
  }
}

export async function saveActiveSession(snapshot: PersistedActiveSession | null): Promise<void> {
  if (snapshot == null) {
    await AsyncStorage.removeItem(KEY_ACTIVE);
    return;
  }
  await writeJson(KEY_ACTIVE, snapshot);
}

export async function loadActiveSession(): Promise<PersistedActiveSession | null> {
  return readJson<PersistedActiveSession | null>(KEY_ACTIVE, null);
}
