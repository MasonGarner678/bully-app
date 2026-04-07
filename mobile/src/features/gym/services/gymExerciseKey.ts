/** Stable storage key for a slot in a workout template (not display name). */
export function gymExerciseKey(workoutId: string, exerciseIndex: number): string {
  return `${workoutId}#${exerciseIndex}`;
}
