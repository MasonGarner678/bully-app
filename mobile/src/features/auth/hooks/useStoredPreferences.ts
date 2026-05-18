/**
 * Hook to read/write stored preferences (mode, intensity).
 * Refetches when the screen using it gains focus so changes (e.g. from mode detail) appear immediately.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { ModeId } from '@/shared/data/modes';
import { modeIdToAppMode, useSetMode } from '@/theme';
import {
  getSelectedModeId,
  setSelectedModeId as persistModeId,
  getBullyIntensity,
  setBullyIntensity as persistIntensity,
  type BullyIntensity,
} from '@/shared/services/storage';
import { refreshNotificationSchedule } from '@/shared/services/notificationService';

const DEFAULT_MODE: ModeId = 'gym';
const DEFAULT_INTENSITY: BullyIntensity = 'medium';

function loadPreferences(): Promise<{ modeId: ModeId; intensity: BullyIntensity }> {
  return Promise.all([getSelectedModeId(), getBullyIntensity()]).then(([modeId, intensity]) => ({
    modeId: modeId ?? DEFAULT_MODE,
    intensity: intensity ?? DEFAULT_INTENSITY,
  }));
}

export function useStoredPreferences(): {
  selectedModeId: ModeId;
  setSelectedModeId: (id: ModeId) => Promise<void>;
  bullyIntensity: BullyIntensity;
  setBullyIntensity: (intensity: BullyIntensity) => Promise<void>;
  isLoading: boolean;
} {
  const [selectedModeId, setModeIdState] = useState<ModeId>(DEFAULT_MODE);
  const [bullyIntensity, setIntensityState] = useState<BullyIntensity>(DEFAULT_INTENSITY);
  const [isLoading, setIsLoading] = useState(true);
  const setThemeMode = useSetMode();

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      loadPreferences().then(({ modeId, intensity }) => {
        if (!cancelled) {
          setModeIdState(modeId);
          setIntensityState(intensity);
          const appMode = modeIdToAppMode(modeId);
          if (appMode) {
            void setThemeMode(appMode);
          }
          setIsLoading(false);
        }
      });
      return () => { cancelled = true; };
    }, [setThemeMode])
  );

  const setSelectedModeId = useCallback(async (id: ModeId) => {
    setModeIdState(id);
    await persistModeId(id);
    const appMode = modeIdToAppMode(id);
    if (appMode) {
      await setThemeMode(appMode);
    }
  }, [setThemeMode]);

  const setBullyIntensity = useCallback(async (intensity: BullyIntensity) => {
    setIntensityState(intensity);
    await persistIntensity(intensity);
    void refreshNotificationSchedule();
  }, []);

  return {
    selectedModeId,
    setSelectedModeId,
    bullyIntensity,
    setBullyIntensity,
    isLoading,
  };
}
