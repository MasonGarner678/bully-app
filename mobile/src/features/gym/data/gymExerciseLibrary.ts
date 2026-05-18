/** TODO: Expand library + thumbnails when exercise media ships. */

import type { GymExercise, GymWorkoutCategory } from '@/features/gym/data/gymWorkouts';

export type ExerciseLibraryEntry = {
  id: string;
  name: string;
  category: GymWorkoutCategory | 'all';
  muscles: string[];
  equipment: string[];
  description: string;
  defaultSets: number;
  defaultReps: number | string;
  difficulty?: 'easy' | 'medium' | 'hard';
};

export const EXERCISE_LIBRARY_CATEGORY_LABELS: { id: ExerciseLibraryEntry['category'] | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'legs', label: 'Legs' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'full_body', label: 'Full body' },
  { id: 'custom', label: 'Custom' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'rest', label: 'Rest' },
];

export const EXERCISE_LIBRARY: ExerciseLibraryEntry[] = [
  {
    id: 'bench_press',
    name: 'Barbell bench press',
    category: 'chest',
    muscles: ['chest', 'triceps'],
    equipment: ['barbell'],
    description: 'Horizontal press for chest strength.',
    defaultSets: 4,
    defaultReps: 8,
    difficulty: 'medium',
  },
  {
    id: 'squat',
    name: 'Back squat',
    category: 'legs',
    muscles: ['quads', 'glutes'],
    equipment: ['barbell'],
    description: 'Primary lower-body strength pattern.',
    defaultSets: 4,
    defaultReps: 6,
    difficulty: 'hard',
  },
  {
    id: 'row',
    name: 'Cable row',
    category: 'back',
    muscles: ['lats', 'biceps'],
    equipment: ['cable'],
    description: 'Horizontal pull for back thickness.',
    defaultSets: 3,
    defaultReps: 12,
    difficulty: 'easy',
  },
  {
    id: 'ohp',
    name: 'Overhead press',
    category: 'shoulders',
    muscles: ['shoulders', 'triceps'],
    equipment: ['barbell'],
    description: 'Vertical press for shoulder strength.',
    defaultSets: 4,
    defaultReps: 8,
    difficulty: 'medium',
  },
];

export function getExerciseLibraryMuscleOptions(entries: ExerciseLibraryEntry[]): string[] {
  const set = new Set<string>();
  entries.forEach((e) => e.muscles.forEach((m) => set.add(m)));
  return [...set].sort();
}

export function getExerciseLibraryEquipmentOptions(entries: ExerciseLibraryEntry[]): string[] {
  const set = new Set<string>();
  entries.forEach((e) => e.equipment.forEach((eq) => set.add(eq)));
  return [...set].sort();
}

export function libraryEntryToGymExercise(entry: ExerciseLibraryEntry): GymExercise {
  return {
    name: entry.name,
    sets: entry.defaultSets,
    reps: entry.defaultReps,
  };
}
