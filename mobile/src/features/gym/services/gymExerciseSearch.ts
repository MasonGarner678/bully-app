/** TODO: Fuzzy search + popularity ranking. */

import type { ExerciseLibraryEntry } from '@/features/gym/data/gymExerciseLibrary';

export type ExerciseSearchFilters = {
  query: string;
  category: ExerciseLibraryEntry['category'] | 'all';
  muscle: string | 'all';
  equipment: string | 'all';
};

export function formatExerciseFilterLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function filterExerciseLibrary(
  entries: ExerciseLibraryEntry[],
  filters: ExerciseSearchFilters
): ExerciseLibraryEntry[] {
  const q = filters.query.trim().toLowerCase();
  return entries.filter((e) => {
    if (filters.category !== 'all' && e.category !== filters.category) return false;
    if (filters.muscle !== 'all' && !e.muscles.includes(filters.muscle)) return false;
    if (filters.equipment !== 'all' && !e.equipment.includes(filters.equipment)) return false;
    if (!q) return true;
    const hay = `${e.name} ${e.description} ${e.muscles.join(' ')} ${e.equipment.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}
