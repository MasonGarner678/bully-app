import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getAppearancePreference,
  setAppearancePreference,
  type AppearancePreference,
} from '@/shared/services/storage';
import { getPalette, type AppearancePalette } from '@/shared/theme/appearancePalette';

type AppearanceContextValue = {
  mode: AppearancePreference;
  isDark: boolean;
  palette: AppearancePalette;
  toggle: () => void;
  setMode: (m: AppearancePreference) => Promise<void>;
  hydrated: boolean;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<AppearancePreference>('light');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    getAppearancePreference().then((v) => {
      setModeState(v);
      setHydrated(true);
    });
  }, []);

  const setMode = useCallback(async (m: AppearancePreference) => {
    setModeState(m);
    await setAppearancePreference(m);
  }, []);

  const toggle = useCallback(() => {
    const next: AppearancePreference = mode === 'light' ? 'dark' : 'light';
    void setMode(next);
  }, [mode, setMode]);

  const palette = useMemo(() => getPalette(mode), [mode]);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      palette,
      toggle,
      setMode,
      hydrated,
    }),
    [mode, palette, toggle, setMode, hydrated]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    throw new Error('useAppearance must be used within AppearanceProvider');
  }
  return ctx;
}
