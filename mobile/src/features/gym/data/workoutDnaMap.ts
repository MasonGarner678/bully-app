/** TODO: Replace with adaptive DNA from workout history. */

import type { GymWorkoutCategory } from '@/features/gym/data/gymWorkouts';

export type WorkoutDnaRow = {
  label: string;
  emphasis: number;
};

const DEFAULT_ROWS: WorkoutDnaRow[] = [
  { label: 'Compound', emphasis: 0.7 },
  { label: 'Volume', emphasis: 0.55 },
  { label: 'Intensity', emphasis: 0.6 },
];

const BY_CATEGORY: Partial<Record<GymWorkoutCategory, WorkoutDnaRow[]>> = {
  chest: [
    { label: 'Press', emphasis: 0.8 },
    { label: 'Triceps', emphasis: 0.5 },
    { label: 'Volume', emphasis: 0.55 },
  ],
  back: [
    { label: 'Pull', emphasis: 0.75 },
    { label: 'Lats', emphasis: 0.65 },
    { label: 'Grip', emphasis: 0.4 },
  ],
  legs: [
    { label: 'Squat pattern', emphasis: 0.85 },
    { label: 'Hinge', emphasis: 0.6 },
    { label: 'Unilateral', emphasis: 0.45 },
  ],
  shoulders: [
    { label: 'Press', emphasis: 0.7 },
    { label: 'Lateral', emphasis: 0.55 },
    { label: 'Rear delt', emphasis: 0.45 },
  ],
  cardio: [
    { label: 'Aerobic', emphasis: 0.9 },
    { label: 'Recovery', emphasis: 0.35 },
  ],
  full_body: [
    { label: 'Full body', emphasis: 0.75 },
    { label: 'Conditioning', emphasis: 0.5 },
  ],
};

export function getWorkoutDnaForCategory(category: GymWorkoutCategory): WorkoutDnaRow[] {
  return BY_CATEGORY[category] ?? DEFAULT_ROWS;
}
