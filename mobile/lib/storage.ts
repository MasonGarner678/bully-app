/**
 * Local persistence for onboarding and preferences.
 * All app storage keys MUST be defined in STORAGE_KEYS below and used via the get/set helpers.
 * Uses AsyncStorage; keys are namespaced with KEY_PREFIX to avoid collisions.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ModeId } from '@/data/modes';

const KEY_PREFIX = '@bully/';

/** Single source of truth for AsyncStorage keys. Add new keys here only. */
export const STORAGE_KEYS = {
  onboardingDone: `${KEY_PREFIX}onboardingDone`,
  selectedModeId: `${KEY_PREFIX}selectedModeId`,
  bullyIntensity: `${KEY_PREFIX}bullyIntensity`,
  /** Tasks key prefix; append date (YYYY-MM-DD) for per-day tasks. */
  tasksPrefix: `${KEY_PREFIX}tasks_`,
  /** Streak stats (current, longest, lastCompletedDate). */
  streak: `${KEY_PREFIX}streak`,
  /** Study sessions per date: { [YYYY-MM-DD]: { sessions: number, lastMethodId?: string } }. */
  studySessions: `${KEY_PREFIX}studySessions`,
  /** Student deadlines: array of { id, title, dateStr, note? }. */
  deadlines: `${KEY_PREFIX}deadlines`,
  /** Student mode custom study content sets. */
  studyContentCustom: `${KEY_PREFIX}studyContentCustomV1`,
  /** Finance Mode: budget, manual transactions, finance streak (local; Supabase-ready shape). */
  financeState: `${KEY_PREFIX}financeStateV1`,
  /** Finance Mode: planned shopping list (needs vs wants, estimates). */
  shoppingList: `${KEY_PREFIX}shoppingListV1`,
  /** Cross-mode discipline: check-ins, gym session outcomes, cached daily scores. */
  disciplineState: `${KEY_PREFIX}disciplineStateV1`,
  /** 'light' | 'dark' — light is default */
  appearance: `${KEY_PREFIX}appearance`,
  /** Achievement unlock timestamps (ISO) keyed by achievement id */
  achievementsUnlockedAt: `${KEY_PREFIX}achievementsUnlockedAtV1`,
} as const;

export type AppearancePreference = 'light' | 'dark';

export async function getAppearancePreference(): Promise<AppearancePreference> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.appearance);
  if (v === 'dark') return 'dark';
  return 'light';
}

export async function setAppearancePreference(pref: AppearancePreference): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.appearance, pref);
}

export type BullyIntensity = 'light' | 'medium' | 'ruthless';

export async function getOnboardingDone(): Promise<boolean> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.onboardingDone);
  return value === 'true';
}

export async function setOnboardingDone(done: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.onboardingDone, done ? 'true' : 'false');
}

export async function getSelectedModeId(): Promise<ModeId | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.selectedModeId);
  return value as ModeId | null;
}

export async function setSelectedModeId(modeId: ModeId): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.selectedModeId, modeId);
}

export async function getBullyIntensity(): Promise<BullyIntensity | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.bullyIntensity);
  if (value !== 'light' && value !== 'medium' && value !== 'ruthless') return null;
  return value;
}

export async function setBullyIntensity(intensity: BullyIntensity): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.bullyIntensity, intensity);
}
