import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GymWorkout } from '@/features/gym/data/gymWorkouts';
import { STORAGE_KEYS, migrateLegacyKey } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

const KEY = STORAGE_KEYS.gymWorkspace;
const RECENT_LIMIT = 8;

export type GymLastSessionSummary = {
  workoutId: string;
  workoutName: string;
  outcome: 'completed' | 'abandoned';
  durationSec: number;
  volume: number;
  newPrCount: number;
  beatLastTime: boolean;
  completedAt: string;
};

export type GymWorkspaceState = {
  weeklyAssignments: Partial<Record<number, string>>;
  editedWorkouts: Record<string, GymWorkout>;
  customWorkouts: GymWorkout[];
  selectedCustomWorkoutId: string | null;
  favoriteWorkoutIds: string[];
  favoriteExerciseIds: string[];
  recentWorkoutIds: string[];
  recentExerciseIds: string[];
  lastSessionSummary: GymLastSessionSummary | null;
};

const EMPTY_STATE: GymWorkspaceState = {
  weeklyAssignments: {},
  editedWorkouts: {},
  customWorkouts: [],
  selectedCustomWorkoutId: null,
  favoriteWorkoutIds: [],
  favoriteExerciseIds: [],
  recentWorkoutIds: [],
  recentExerciseIds: [],
  lastSessionSummary: null,
};

function isWorkout(value: unknown): value is GymWorkout {
  if (!value || typeof value !== 'object') return false;
  const workout = value as GymWorkout;
  return (
    typeof workout.id === 'string' &&
    typeof workout.name === 'string' &&
    typeof workout.category === 'string' &&
    Array.isArray(workout.exercises)
  );
}

function uniqRecent(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))].slice(0, RECENT_LIMIT);
}

function parseState(raw: string | null): GymWorkspaceState {
  if (!raw) return { ...EMPTY_STATE };
  try {
    const parsed = JSON.parse(raw) as Partial<GymWorkspaceState>;
    return {
      weeklyAssignments:
        parsed.weeklyAssignments && typeof parsed.weeklyAssignments === 'object'
          ? parsed.weeklyAssignments
          : {},
      editedWorkouts:
        parsed.editedWorkouts && typeof parsed.editedWorkouts === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.editedWorkouts).filter(([, workout]) => isWorkout(workout))
            )
          : {},
      customWorkouts: Array.isArray(parsed.customWorkouts)
        ? parsed.customWorkouts.filter(isWorkout)
        : [],
      selectedCustomWorkoutId:
        typeof parsed.selectedCustomWorkoutId === 'string' ? parsed.selectedCustomWorkoutId : null,
      favoriteWorkoutIds: Array.isArray(parsed.favoriteWorkoutIds)
        ? parsed.favoriteWorkoutIds.filter((x): x is string => typeof x === 'string')
        : [],
      favoriteExerciseIds: Array.isArray(parsed.favoriteExerciseIds)
        ? parsed.favoriteExerciseIds.filter((x): x is string => typeof x === 'string')
        : [],
      recentWorkoutIds: Array.isArray(parsed.recentWorkoutIds)
        ? uniqRecent(parsed.recentWorkoutIds.filter((x): x is string => typeof x === 'string'))
        : [],
      recentExerciseIds: Array.isArray(parsed.recentExerciseIds)
        ? uniqRecent(parsed.recentExerciseIds.filter((x): x is string => typeof x === 'string'))
        : [],
      lastSessionSummary:
        parsed.lastSessionSummary && typeof parsed.lastSessionSummary === 'object'
          ? (parsed.lastSessionSummary as GymLastSessionSummary)
          : null,
    };
  } catch (error) {
    logger.debug('gymWorkspaceStorage.parseState', error);
    return { ...EMPTY_STATE };
  }
}

export async function loadGymWorkspaceState(): Promise<GymWorkspaceState> {
  await migrateLegacyKey(KEY);
  const raw = await AsyncStorage.getItem(KEY);
  return parseState(raw);
}

export async function saveGymWorkspaceState(state: GymWorkspaceState): Promise<void> {
  await migrateLegacyKey(KEY);
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
  // TODO: PLUS FEATURE - advanced gym analytics cloud sync
  // TODO: GROUP FEATURE - challenge participation hook
}

export async function patchGymWorkspaceState(
  patcher: (prev: GymWorkspaceState) => GymWorkspaceState
): Promise<GymWorkspaceState> {
  const prev = await loadGymWorkspaceState();
  const next = patcher(prev);
  await saveGymWorkspaceState(next);
  return next;
}

export function pushRecentId(items: string[], id: string): string[] {
  return uniqRecent([id, ...items.filter((item) => item !== id)]);
}
