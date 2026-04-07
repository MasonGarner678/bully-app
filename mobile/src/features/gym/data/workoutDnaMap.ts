import type { GymWorkoutCategory } from '@/features/gym/data/gymWorkouts';

/** Visual-only muscle emphasis (structure of the day). Not tied to analytics yet. */
export type WorkoutDnaRow = { label: string; emphasis: number }; // 0–1 bar width

const DEFAULT_CUSTOM: WorkoutDnaRow[] = [
  { label: 'Primary focus', emphasis: 0.55 },
  { label: 'Secondary', emphasis: 0.35 },
  { label: 'Accessory', emphasis: 0.2 },
];

/** Hardcoded emphasis by category — coach-style “shape of the workout”. */
export const WORKOUT_DNA_BY_CATEGORY: Partial<Record<GymWorkoutCategory, WorkoutDnaRow[]>> = {
  chest: [
    { label: 'Chest', emphasis: 0.88 },
    { label: 'Triceps', emphasis: 0.52 },
    { label: 'Shoulders', emphasis: 0.22 },
  ],
  back: [
    { label: 'Back', emphasis: 0.9 },
    { label: 'Biceps', emphasis: 0.45 },
    { label: 'Rear delts', emphasis: 0.25 },
  ],
  legs: [
    { label: 'Legs', emphasis: 0.92 },
    { label: 'Glutes', emphasis: 0.55 },
    { label: 'Core', emphasis: 0.2 },
  ],
  shoulders: [
    { label: 'Shoulders', emphasis: 0.88 },
    { label: 'Traps', emphasis: 0.4 },
    { label: 'Arms', emphasis: 0.28 },
  ],
  cardio: [
    { label: 'Conditioning', emphasis: 0.85 },
    { label: 'Legs', emphasis: 0.35 },
    { label: 'Core', emphasis: 0.25 },
  ],
  custom: DEFAULT_CUSTOM,
  full_body: [
    { label: 'Full body', emphasis: 0.75 },
    { label: 'Compound', emphasis: 0.6 },
    { label: 'Accessory', emphasis: 0.3 },
  ],
  recovery: [
    { label: 'Recovery', emphasis: 0.7 },
    { label: 'Mobility', emphasis: 0.45 },
    { label: 'Light pump', emphasis: 0.25 },
  ],
  rest: [
    { label: 'Rest', emphasis: 0.5 },
    { label: 'Active recovery', emphasis: 0.3 },
    { label: '—', emphasis: 0.1 },
  ],
};

export function getWorkoutDnaForCategory(category: GymWorkoutCategory): WorkoutDnaRow[] {
  return WORKOUT_DNA_BY_CATEGORY[category] ?? DEFAULT_CUSTOM;
}
