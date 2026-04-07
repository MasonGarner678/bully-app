import type { GymWorkout } from '@/features/gym/data/gymWorkouts';

export function parseRepsForVolume(reps: number | string): number {
  if (typeof reps === 'number' && Number.isFinite(reps)) return Math.max(0, reps);
  if (reps === 'max') return 8;
  const n = parseInt(String(reps), 10);
  return Number.isFinite(n) ? Math.max(0, n) : 8;
}

/**
 * Simple volume score: Σ setsDone × reps × effectiveWeight.
 * When weight is missing, uses 1 so bodyweight work still trends.
 */
export function computeSessionVolume(
  workout: GymWorkout,
  sessionSetsDone: number[],
  exerciseWeightsKg: (number | null)[]
): number {
  let total = 0;
  workout.exercises.forEach((ex, i) => {
    const sets = Math.max(0, sessionSetsDone[i] ?? 0);
    const reps = parseRepsForVolume(ex.reps);
    const w = exerciseWeightsKg[i];
    const effective = w != null && w > 0 ? w : 1;
    total += sets * reps * effective;
  });
  return Math.round(total * 10) / 10;
}
