import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { useSetThemePreference, useTheme, useThemeContext } from '@/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

export type AppearancePreference = 'light' | 'dark';

type AppearanceContextValue = {
  mode: AppearancePreference;
  isDark: boolean;
  palette: AppearancePalette;
  toggle: () => void;
  setMode: (m: AppearancePreference) => Promise<void>;
  hydrated: boolean;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function themeColorsToPalette(colors: ReturnType<typeof useTheme>['colors']): AppearancePalette {
  return {
    background: colors.background,
    surface: colors.surface,
    surfaceElevated: colors.surfaceElevated,
    card: colors.card,
    text: colors.text,
    textSecondary: colors.textSecondary,
    textMuted: colors.textMuted,
    border: colors.border,
    borderLight: colors.borderLight,
    tabBar: colors.tabBar,
    tabBarBorder: colors.tabBarBorder,
    tabActive: colors.tabActive,
    tabInactive: colors.tabInactive,
  };
}

/** Bridges legacy useAppearance() to the centralized theme system. */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const { hydrated } = useThemeContext();
  const setThemePreference = useSetThemePreference();

  const mode: AppearancePreference = theme.scheme === 'dark' ? 'dark' : 'light';

  const setMode = useCallback(
    async (m: AppearancePreference) => {
      await setThemePreference(m);
    },
    [setThemePreference]
  );

  const toggle = useCallback(() => {
    const next: AppearancePreference = mode === 'light' ? 'dark' : 'light';
    void setMode(next);
  }, [mode, setMode]);

  const palette = useMemo(() => themeColorsToPalette(theme.colors), [theme.colors]);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      mode,
      isDark: theme.scheme === 'dark',
      palette,
      toggle,
      setMode,
      hydrated,
    }),
    [mode, theme.scheme, palette, toggle, setMode, hydrated]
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
