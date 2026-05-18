/** TODO: Refined volume model (tempo, RPE, partial reps). */

import type { GymWorkout } from '@/features/gym/data/gymWorkouts';

export function parseRepsForVolume(reps: number | string): number {
  if (typeof reps === 'number') return reps;
  const n = parseInt(String(reps).replace(/\D/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : 8;
}

export function computeSessionVolume(
  workout: GymWorkout,
  setsDone: number[],
  weightsKg: (number | null)[]
): number {
  let total = 0;
  for (let i = 0; i < workout.exercises.length; i++) {
    const ex = workout.exercises[i]!;
    const reps = parseRepsForVolume(ex.reps);
    const sets = Math.min(ex.sets, setsDone[i] ?? 0);
    const w = weightsKg[i] ?? 0;
    total += sets * reps * (w > 0 ? w : 1);
  }
  return Math.round(total);
}
