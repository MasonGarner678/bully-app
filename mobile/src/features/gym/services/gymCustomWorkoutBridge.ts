/**
 * Connects the exercise library screen to Home’s Custom Workout state without
 * lifting all gym state into a global store. Registered while Home is mounted.
 */

import type { GymExercise, GymWorkout } from '@/features/gym/data/gymWorkouts';

type Handlers = {
  getCustomWorkout: () => GymWorkout;
  setCustomWorkout: (w: GymWorkout) => void;
  focusCustomWorkoutTab: () => void;
};

let handlers: Handlers | null = null;

export function setGymCustomWorkoutBridge(next: Handlers | null): void {
  handlers = next;
}

export function appendExerciseToCustomWorkout(ex: GymExercise): { totalExercises: number } | null {
  if (!handlers) return null;
  const w = handlers.getCustomWorkout();
  const next: GymWorkout = { ...w, exercises: [...w.exercises, ex] };
  handlers.setCustomWorkout(next);
  return { totalExercises: next.exercises.length };
}

export function focusCustomWorkoutTabFromLibrary(): void {
  handlers?.focusCustomWorkoutTab();
}
