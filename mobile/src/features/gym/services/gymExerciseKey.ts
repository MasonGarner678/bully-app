/** Stable key for per-exercise performance in Gym OS. */

export function gymExerciseKey(workoutId: string, exerciseIndex: number): string {
  return `${workoutId}::${exerciseIndex}`;
}
