import type { GymExercise, GymWorkout } from '@/features/gym/data/gymWorkouts';

export type WorkoutAdjustment = {
  /** Added to numeric prescribed reps (clamped per exercise). */
  repsOffset: number;
  /** Added to prescribed sets. */
  setsOffset: number;
};

export type GymAdaptiveSuggestion = {
  label: string;
  suggestedWeightDeltaKg: number | null;
};

const REPS_OFF_MIN = -3;
const REPS_OFF_MAX = 3;
const SETS_OFF_MIN = -1;
const SETS_OFF_MAX = 1;
const SETS_MIN = 1;
const SETS_MAX = 8;
const REPS_MIN = 4;
const REPS_MAX = 35;

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function applyOutcomeToAdjustment(
  prev: WorkoutAdjustment | undefined,
  outcome: 'completed' | 'abandoned'
): WorkoutAdjustment {
  const base = prev ?? { repsOffset: 0, setsOffset: 0 };
  if (outcome === 'completed') {
    return {
      repsOffset: clamp(base.repsOffset + 1, REPS_OFF_MIN, REPS_OFF_MAX),
      setsOffset: clamp(base.setsOffset + 1, SETS_OFF_MIN, SETS_OFF_MAX),
    };
  }
  return {
    repsOffset: clamp(base.repsOffset - 1, REPS_OFF_MIN, REPS_OFF_MAX),
    setsOffset: clamp(base.setsOffset - 1, SETS_OFF_MIN, SETS_OFF_MAX),
  };
}

function adjustExercise(ex: GymExercise, adj: WorkoutAdjustment): GymExercise {
  const nextSets = clamp(ex.sets + adj.setsOffset, SETS_MIN, SETS_MAX);
  if (typeof ex.reps === 'number') {
    const nr = clamp(ex.reps + adj.repsOffset, REPS_MIN, REPS_MAX);
    return { ...ex, sets: nextSets, reps: nr };
  }
  return { ...ex, sets: nextSets };
}

/** Non-destructive clone with adaptive offsets applied to template workout. */
export function applyAdjustmentToWorkout(workout: GymWorkout, adj: WorkoutAdjustment | undefined): GymWorkout {
  if (!adj || (adj.repsOffset === 0 && adj.setsOffset === 0)) {
    return workout;
  }
  return {
    ...workout,
    exercises: workout.exercises.map((ex) => adjustExercise(ex, adj)),
  };
}

export function getAdaptiveSuggestion(adj: WorkoutAdjustment | undefined): GymAdaptiveSuggestion {
  const normalized = adj ?? { repsOffset: 0, setsOffset: 0 };
  if (normalized.repsOffset > 0 || normalized.setsOffset > 0) {
    return {
      label: `Next time: +${normalized.setsOffset > 0 ? `${normalized.setsOffset} set` : `${normalized.repsOffset} reps`} pressure`,
      suggestedWeightDeltaKg: normalized.repsOffset >= 2 ? 2.5 : normalized.repsOffset >= 1 ? 1.25 : null,
    };
  }
  if (normalized.repsOffset < 0 || normalized.setsOffset < 0) {
    return {
      label: `Next time: dial it back and finish clean`,
      suggestedWeightDeltaKg: -1.25,
    };
  }
  return {
    label: 'Next time: match this cleanly before chasing more',
    suggestedWeightDeltaKg: null,
  };
}
