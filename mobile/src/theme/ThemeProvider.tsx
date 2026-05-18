import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  createResolvedTheme,
  resolveColorScheme,
  THEME_STORAGE_KEYS,
  type AppMode,
  type ResolvedTheme,
  type ThemePreference,
} from './tokens';

type ThemeContextValue = {
  theme: ResolvedTheme;
  hydrated: boolean;
  setMode: (mode: AppMode) => Promise<void>;
  setThemePreference: (preference: ThemePreference) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

type ThemeProviderProps = {
  children: React.ReactNode;
  initialMode?: AppMode;
  initialPreference?: ThemePreference;
};

async function readStoredPreference(): Promise<ThemePreference | null> {
  const v = await AsyncStorage.getItem(THEME_STORAGE_KEYS.preference);
  if (v === 'light' || v === 'dark' || v === 'system') return v;
  return null;
}

async function readStoredMode(): Promise<AppMode | null> {
  const v = await AsyncStorage.getItem(THEME_STORAGE_KEYS.mode);
  if (v === 'student' || v === 'finance' || v === 'gym') return v;
  return null;
}

export function ThemeProvider({
  children,
  initialMode = 'student',
  initialPreference = 'system',
}: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<AppMode>(initialMode);
  const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedPref, storedMode] = await Promise.all([
        readStoredPreference(),
        readStoredMode(),
      ]);
      if (cancelled) return;
      if (storedPref) setPreferenceState(storedPref);
      if (storedMode) setModeState(storedMode);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const scheme = useMemo(
    () => resolveColorScheme(preference, systemScheme),
    [preference, systemScheme]
  );

  const theme = useMemo(
    () => createResolvedTheme(scheme, preference, mode),
    [scheme, preference, mode]
  );

  const setMode = useCallback(async (next: AppMode) => {
    setModeState(next);
    await AsyncStorage.setItem(THEME_STORAGE_KEYS.mode, next);
  }, []);

  const setThemePreference = useCallback(async (next: ThemePreference) => {
    setPreferenceState(next);
    await AsyncStorage.setItem(THEME_STORAGE_KEYS.preference, next);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, hydrated, setMode, setThemePreference }),
    [theme, hydrated, setMode, setThemePreference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ResolvedTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx.theme;
}

export function useThemedStyles<T>(factory: (theme: ResolvedTheme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [theme, factory]);
}

export function useSetMode(): (mode: AppMode) => Promise<void> {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useSetMode must be used within ThemeProvider');
  }
  return ctx.setMode;
}

export function useSetThemePreference(): (preference: ThemePreference) => Promise<void> {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useSetThemePreference must be used within ThemeProvider');
  }
  return ctx.setThemePreference;
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeContext must be used within ThemeProvider');
  }
  return ctx;
}
