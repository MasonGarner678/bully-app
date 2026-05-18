import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ModeId } from '@/shared/data/modes';

import { THEME_STORAGE_KEYS, type AppMode } from './tokens';

/** Maps dashboard focus mode ids to theme accent modes. */
export function modeIdToAppMode(modeId: ModeId): AppMode | null {
  switch (modeId) {
    case 'school':
      return 'student';
    case 'money':
      return 'finance';
    case 'gym':
      return 'gym';
    default:
      return null;
  }
}

/** Persists theme app mode when a focus mode with accents is selected. */
export async function persistAppModeForModeId(modeId: ModeId): Promise<AppMode | null> {
  const appMode = modeIdToAppMode(modeId);
  if (appMode) {
    await AsyncStorage.setItem(THEME_STORAGE_KEYS.mode, appMode);
  }
  return appMode;
}
