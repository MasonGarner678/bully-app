/**
 * Pure search/filter for the exercise library. Expand later with ranking, synonyms, or AI (Plus).
 */

import type { ExerciseLibraryCategory, ExerciseLibraryEntry } from '@/features/gym/data/gymExerciseLibrary';

export type ExerciseSearchFilters = {
  query: string;
  category: ExerciseLibraryCategory | 'all';
  muscle: string | 'all';
  equipment: string | 'all';
};

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

/** Humanize slug for UI chips (dumbbell → Dumbbell, yoga_mat → Yoga mat). */
export function formatExerciseFilterLabel(slug: string): string {
  return slug
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function matchesQuery(entry: ExerciseLibraryEntry, rawQuery: string): boolean {
  const q = normalize(rawQuery);
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = [
    entry.name,
    entry.description,
    entry.category,
    ...(entry.muscles ?? []),
    ...(entry.equipment ?? []),
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

export function filterExerciseLibrary(
  entries: readonly ExerciseLibraryEntry[],
  filters: ExerciseSearchFilters
): ExerciseLibraryEntry[] {
  return entries.filter((entry) => {
    if (filters.category !== 'all' && entry.category !== filters.category) return false;
    if (filters.muscle !== 'all' && !entry.muscles.includes(filters.muscle)) return false;
    if (filters.equipment !== 'all' && !entry.equipment.includes(filters.equipment)) return false;
    if (!matchesQuery(entry, filters.query)) return false;
    return true;
  });
}
