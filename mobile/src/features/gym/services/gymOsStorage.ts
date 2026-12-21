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
import { flushIfDirty, isRemoteReady, markDirty } from '@/services/sync/remoteReady';
import { STORAGE_KEYS, migrateLegacyKey } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

// One flag for the module; only a full pushLocalToRemote (via flushIfDirty) clears it,
// because the log writer is insert-style.
const SYNC_MODULE = 'gymOsStorage';

const KEY_PERF = STORAGE_KEYS.gymOsPerf;
const KEY_ADJ = STORAGE_KEYS.gymOsAdjustments;
const KEY_LOG = STORAGE_KEYS.gymOsSessionLog;
const KEY_ACTIVE = STORAGE_KEYS.gymOsActiveSession;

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
    await migrateLegacyKey(key);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    logger.warn('gymOsStorage.readJson', error);
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  await migrateLegacyKey(key);
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

async function readLocalSessionLogs(): Promise<SessionLogEntry[]> {
  const list = await readJson<SessionLogEntry[]>(KEY_LOG, []);
  return Array.isArray(list) ? list.slice(-120) : [];
}

export async function loadExercisePerformances(): Promise<Record<string, ExercisePerformanceRecord>> {
  if (!(await isRemoteReady())) return readJson(KEY_PERF, {});
  if (!(await flushIfDirty(SYNC_MODULE, pushLocalToRemote))) return readJson(KEY_PERF, {});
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
  if (!(await isRemoteReady())) return;
  try {
    await saveExercisePerformancesRemote(map);
  } catch (error) {
    logger.warn('gymOsStorage.saveExercisePerformances', error);
    await markDirty(SYNC_MODULE);
    // local cache remains available offline
  }
}

export async function loadWorkoutAdjustments(): Promise<Record<string, WorkoutAdjustment>> {
  if (!(await isRemoteReady())) return readJson(KEY_ADJ, {});
  if (!(await flushIfDirty(SYNC_MODULE, pushLocalToRemote))) return readJson(KEY_ADJ, {});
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
  if (!(await isRemoteReady())) return;
  try {
    await saveWorkoutAdjustmentsRemote(map);
  } catch (error) {
    logger.warn('gymOsStorage.saveWorkoutAdjustments', error);
    await markDirty(SYNC_MODULE);
    // local cache remains available offline
  }
}

export async function loadSessionLogs(): Promise<SessionLogEntry[]> {
  if (!(await isRemoteReady())) return readLocalSessionLogs();
  if (!(await flushIfDirty(SYNC_MODULE, pushLocalToRemote))) return readLocalSessionLogs();
  try {
    const remote = await loadSessionLogsRemote();
    await writeJson(KEY_LOG, remote);
    return remote;
  } catch (error) {
    logger.warn('gymOsStorage.loadSessionLogs', error);
    return readLocalSessionLogs();
  }
}

export async function appendSessionLog(entry: SessionLogEntry): Promise<void> {
  const cur = await loadSessionLogs();
  cur.push(entry);
  await writeJson(KEY_LOG, cur.slice(-120));
  if (!(await isRemoteReady())) return;
  try {
    await appendSessionLogRemote(entry);
  } catch (error) {
    logger.warn('gymOsStorage.appendSessionLog', error);
    await markDirty(SYNC_MODULE);
    // local cache remains available offline
  }
}

export async function saveActiveSession(snapshot: PersistedActiveSession | null): Promise<void> {
  if (snapshot == null) {
    await migrateLegacyKey(KEY_ACTIVE);
    await AsyncStorage.removeItem(KEY_ACTIVE);
    return;
  }
  await writeJson(KEY_ACTIVE, snapshot);
}

export async function loadActiveSession(): Promise<PersistedActiveSession | null> {
  return readJson<PersistedActiveSession | null>(KEY_ACTIVE, null);
}

function sessionLogSignature(e: SessionLogEntry): string {
  // Rounded like the server columns (integer seconds, numeric(12,2) volume).
  const volume = Math.round(Number(e.volume) * 100) / 100;
  return JSON.stringify([e.date, e.workoutId, e.outcome, Math.round(e.durationSec), volume]);
}

/**
 * One-time upload of local gym data (see services/sync/initialSeed.ts). Throws on failure.
 * Performances and adjustments are upserts. Session logs are inserts, so logs already on
 * the server are skipped; a retried seed after a partial failure doesn't duplicate them.
 * The active (in-progress) session is local-only and not uploaded.
 */
export async function pushLocalToRemote(): Promise<void> {
  const perf = await readJson<Record<string, ExercisePerformanceRecord>>(KEY_PERF, {});
  if (Object.keys(perf).length > 0) await saveExercisePerformancesRemote(perf);

  const adjustments = await readJson<Record<string, WorkoutAdjustment>>(KEY_ADJ, {});
  if (Object.keys(adjustments).length > 0) await saveWorkoutAdjustmentsRemote(adjustments);

  const logs = await readLocalSessionLogs();
  if (logs.length === 0) return;
  const remaining = new Map<string, number>();
  for (const r of await loadSessionLogsRemote()) {
    const key = sessionLogSignature(r);
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  for (const entry of logs) {
    const key = sessionLogSignature(entry);
    const already = remaining.get(key) ?? 0;
    if (already > 0) {
      remaining.set(key, already - 1);
      continue;
    }
    await appendSessionLogRemote(entry);
  }
}

function maxNullable(a: number | null, b: number | null): number | null {
  if (a == null) return b;
  if (b == null) return a;
  return Math.max(a, b);
}

/** Performance: best* is the per-field max; last* comes from the more recently updated record. */
function mergePerformance(
  remote: ExercisePerformanceRecord,
  local: ExercisePerformanceRecord
): ExercisePerformanceRecord {
  const newer = local.lastUpdated > remote.lastUpdated ? local : remote;
  return {
    ...newer,
    bestWeight: maxNullable(remote.bestWeight, local.bestWeight),
    bestReps: maxNullable(remote.bestReps, local.bestReps),
  };
}

function mergePerformanceMaps(
  remote: Record<string, ExercisePerformanceRecord>,
  local: Record<string, ExercisePerformanceRecord>
): Record<string, ExercisePerformanceRecord> {
  const out = { ...local, ...remote };
  for (const key of Object.keys(remote)) {
    if (local[key]) out[key] = mergePerformance(remote[key], local[key]);
  }
  return out;
}

/**
 * Logs have no stable id: match by the same signature the seeder uses (as a multiset), keep
 * every remote log plus the unmatched local ones, oldest first. Like the module itself, only
 * the newest 120 are kept, so very old local-only logs can fall off and are not uploaded.
 */
function mergeSessionLogs(remote: SessionLogEntry[], local: SessionLogEntry[]): SessionLogEntry[] {
  const unmatched = new Map<string, number>();
  for (const r of remote) {
    const key = sessionLogSignature(r);
    unmatched.set(key, (unmatched.get(key) ?? 0) + 1);
  }
  const localOnly = local.filter((entry) => {
    const key = sessionLogSignature(entry);
    const count = unmatched.get(key) ?? 0;
    if (count === 0) return true;
    unmatched.set(key, count - 1);
    return false;
  });
  return [...remote, ...localOnly].sort((a, b) => a.date.localeCompare(b.date)).slice(-120);
}

/**
 * Signing in to an existing account (see services/sync/initialSeed.ts): fold the server's gym
 * data into local storage before the push. Adjustments: union by workout id, remote wins.
 * Writes local only. Throws if any fetch fails.
 */
export async function mergeRemoteIntoLocal(): Promise<void> {
  // Fetch everything first, then read+write local back to back.
  const [remotePerf, remoteAdj, remoteLogs] = await Promise.all([
    loadExercisePerformancesRemote(),
    loadWorkoutAdjustmentsRemote(),
    loadSessionLogsRemote(),
  ]);
  const perf = await readJson<Record<string, ExercisePerformanceRecord>>(KEY_PERF, {});
  await writeJson(KEY_PERF, mergePerformanceMaps(remotePerf, perf));
  const adjustments = await readJson<Record<string, WorkoutAdjustment>>(KEY_ADJ, {});
  await writeJson(KEY_ADJ, { ...adjustments, ...remoteAdj });
  await writeJson(KEY_LOG, mergeSessionLogs(remoteLogs, await readLocalSessionLogs()));
}
