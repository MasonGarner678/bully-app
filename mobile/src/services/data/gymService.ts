import type { GymWorkout } from '@/features/gym/data/gymWorkouts';
import type { WorkoutAdjustment } from '@/features/gym/services/gymAdaptive';
import type {
  ExercisePerformanceRecord,
  SessionLogEntry,
} from '@/features/gym/services/gymOsStorage';
import { getSupabaseClient } from '@/services/supabase/client';
import { getModeState, requireAuthenticatedUserId, setModeState } from '@/services/data/userService';

type WorkoutSessionRow = {
  id: string;
  user_id: string;
  workout_id: string | null;
  workout_name: string;
  started_at: string;
  ended_at: string | null;
  outcome: 'completed' | 'abandoned';
  duration_sec: number;
  volume: number;
};

type PrRecordRow = {
  id: string;
  user_id: string;
  exercise_key: string;
  last_weight: number | null;
  last_reps: number | null;
  best_weight: number | null;
  best_reps: number | null;
  last_updated: string;
};

type GymModePayload = {
  adjustments?: Record<string, WorkoutAdjustment>;
};

const GYM_MODE = 'gym';

export async function getCompletedWorkoutCountRemote(): Promise<number> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { count, error } = await supabase
    .from('workout_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('outcome', 'completed');
  if (error) throw error;
  return count ?? 0;
}

export async function loadSessionLogsRemote(): Promise<SessionLogEntry[]> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('workout_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .limit(120)
    .returns<WorkoutSessionRow[]>();
  if (error) throw error;
  return (data ?? []).map((row) => ({
    date: row.started_at.slice(0, 10),
    workoutId: row.workout_id ?? row.workout_name,
    outcome: row.outcome,
    durationSec: row.duration_sec,
    volume: row.volume,
  }));
}

export async function appendSessionLogRemote(entry: SessionLogEntry): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('workout_sessions').insert({
    user_id: userId,
    workout_id: entry.workoutId,
    workout_name: entry.workoutId,
    started_at: `${entry.date}T12:00:00.000Z`,
    ended_at: `${entry.date}T12:00:00.000Z`,
    outcome: entry.outcome,
    duration_sec: entry.durationSec,
    volume: entry.volume,
  });
  if (error) throw error;
}

export async function loadExercisePerformancesRemote(): Promise<Record<string, ExercisePerformanceRecord>> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('pr_records')
    .select('*')
    .eq('user_id', userId)
    .returns<PrRecordRow[]>();
  if (error) throw error;
  return Object.fromEntries(
    (data ?? []).map((row) => [
      row.exercise_key,
      {
        lastWeight: row.last_weight,
        lastReps: row.last_reps,
        bestWeight: row.best_weight,
        bestReps: row.best_reps,
        lastUpdated: row.last_updated,
      } satisfies ExercisePerformanceRecord,
    ])
  );
}

export async function saveExercisePerformancesRemote(
  map: Record<string, ExercisePerformanceRecord>
): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const rows = Object.entries(map).map(([exerciseKey, value]) => ({
    user_id: userId,
    exercise_key: exerciseKey,
    last_weight: value.lastWeight,
    last_reps: value.lastReps,
    best_weight: value.bestWeight,
    best_reps: value.bestReps,
    last_updated: value.lastUpdated,
  }));
  const { error } = await supabase
    .from('pr_records')
    .upsert(rows, { onConflict: 'user_id,exercise_key' });
  if (error) throw error;
}

export async function loadWorkoutAdjustmentsRemote(): Promise<Record<string, WorkoutAdjustment>> {
  const state = await getModeState(GYM_MODE);
  const payload = (state?.data ?? {}) as GymModePayload;
  return payload.adjustments ?? {};
}

export async function saveWorkoutAdjustmentsRemote(
  map: Record<string, WorkoutAdjustment>
): Promise<void> {
  const state = await getModeState(GYM_MODE);
  await setModeState(GYM_MODE, {
    ...(state?.data ?? {}),
    adjustments: map,
  });
}

export async function listWorkoutTemplates() {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('workout_templates')
    .select('*')
    .or(`user_id.is.null,user_id.eq.${userId}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function upsertWorkoutTemplate(workout: GymWorkout): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('workout_templates').upsert({
    id: workout.id,
    user_id: userId,
    name: workout.name,
    category: workout.category,
    focus: workout.focus,
    exercises_json: workout.exercises,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
