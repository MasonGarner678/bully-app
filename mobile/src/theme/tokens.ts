/**
 * Bully design tokens — palette, semantic schemes, mode accents, layout, motion.
 */

export type AppMode = 'student' | 'finance' | 'gym';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ColorScheme = 'light' | 'dark';

/** Raw brand palette (mode-agnostic). */
export const palette = {
  black: '#0a0a0b',
  white: '#fafafa',
  zinc50: '#fafafa',
  zinc100: '#f4f4f5',
  zinc200: '#e4e4e7',
  zinc300: '#d4d4d8',
  zinc400: '#a1a1aa',
  zinc500: '#71717a',
  zinc600: '#52525b',
  zinc700: '#3f3f46',
  zinc800: '#27272a',
  zinc900: '#18181b',
  zinc950: '#0b0b0d',
  red500: '#ef4444',
  red600: '#dc2626',
  orange500: '#f97316',
  emerald500: '#22c55e',
  emerald600: '#16a34a',
  violet500: '#8b5cf6',
  violet600: '#7c3aed',
  blue500: '#3b82f6',
  blue600: '#2563eb',
  cyan400: '#22d3ee',
} as const;

export type ModeAccent = {
  primary: string;
  secondary: string;
  muted: string;
  gradient: readonly [string, string, string];
  glow: string;
};

/** Mode accents — gym is red/orange (not lime). */
export const modeAccents: Record<AppMode, ModeAccent> = {
  student: {
    primary: '#7c3aed',
    secondary: '#3b82f6',
    muted: 'rgba(124, 58, 237, 0.18)',
    gradient: ['#7c3aed', '#6366f1', '#2563eb'] as const,
    glow: 'rgba(124, 58, 237, 0.35)',
  },
  finance: {
    primary: '#22c55e',
    secondary: '#10b981',
    muted: 'rgba(34, 197, 94, 0.18)',
    gradient: ['#22c55e', '#10b981', '#059669'] as const,
    glow: 'rgba(34, 197, 94, 0.32)',
  },
  gym: {
    primary: '#ef4444',
    secondary: '#f97316',
    muted: 'rgba(239, 68, 68, 0.18)',
    gradient: ['#ef4444', '#f97316', '#ea580c'] as const,
    glow: 'rgba(239, 68, 68, 0.32)',
  },
};

export type SemanticColors = {
  background: string;
  surface: string;
  surfaceElevated: string;
  card: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderLight: string;
  tabBar: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
  accent: string;
  accentSecondary: string;
  accentMuted: string;
  success: string;
  warning: string;
  error: string;
  overlay: string;
};

export const semantic = {
  light: {
    background: '#f7f8fa',
    surface: '#eef0f4',
    surfaceElevated: '#f3f5f9',
    card: '#fcfcfe',
    text: '#18181b',
    textSecondary: '#52525b',
    textMuted: '#71717a',
    border: '#e2e5eb',
    borderLight: '#d8dce4',
    tabBar: '#fbfbfc',
    tabBarBorder: '#e8ebf0',
    tabActive: '#18181b',
    tabInactive: '#71717a',
    accent: palette.violet600,
    accentSecondary: palette.blue600,
    accentMuted: 'rgba(124, 58, 237, 0.12)',
    success: palette.emerald600,
    warning: '#ca8a04',
    error: palette.red600,
    overlay: 'rgba(24, 24, 27, 0.45)',
  },
  dark: {
    background: '#0b0b0d',
    surface: '#131316',
    surfaceElevated: '#1c1c22',
    card: '#1a1a21',
    text: '#fafafa',
    textSecondary: '#a1a1aa',
    textMuted: '#71717a',
    border: '#2a2a32',
    borderLight: '#3f3f46',
    tabBar: '#101014',
    tabBarBorder: '#25252d',
    tabActive: '#fafafa',
    tabInactive: '#52525b',
    accent: palette.violet500,
    accentSecondary: palette.blue500,
    accentMuted: 'rgba(139, 92, 246, 0.2)',
    success: palette.emerald500,
    warning: '#eab308',
    error: palette.red500,
    overlay: 'rgba(0, 0, 0, 0.55)',
  },
} as const satisfies Record<ColorScheme, SemanticColors>;

/** Alias for design-spec exports (`semanticTokens`). */
export const semanticTokens = semantic;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  section: 28,
  screenX: 20,
  cardPad: 18,
} as const;

export const radii = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 28,
  full: 9999,
} as const;

export const fontFamilies = {
  sansRegular: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  displayBold: 'SpaceGrotesk_700Bold',
  mono: 'SpaceMono_400Regular',
} as const;

export const typography = {
  hero: {
    fontSize: 32,
    fontWeight: '700' as const,
    letterSpacing: -0.8,
    lineHeight: 38,
    fontFamily: fontFamilies.displayBold,
  },
  h1: {
    fontSize: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
    lineHeight: 32,
    fontFamily: fontFamilies.displayBold,
  },
  h2: {
    fontSize: 20,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    lineHeight: 26,
    fontFamily: fontFamilies.sansSemiBold,
  },
  h3: {
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 22,
    fontFamily: fontFamilies.sansSemiBold,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
    fontFamily: fontFamilies.sansRegular,
  },
  bodyStrong: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 24,
    fontFamily: fontFamilies.sansSemiBold,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
    fontFamily: fontFamilies.sansRegular,
  },
  captionStrong: {
    fontSize: 13,
    fontWeight: '600' as const,
    lineHeight: 18,
    fontFamily: fontFamilies.sansMedium,
  },
  label: {
    fontSize: 11,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
    lineHeight: 14,
    fontFamily: fontFamilies.sansBold,
  },
  mono: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
    fontFamily: fontFamilies.mono,
  },
} as const;

export const elevation = {
  none: {},
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;

export const gradients = {
  heroFade: (bottom: string) => [bottom, 'transparent'] as const,
  modeAccent: (mode: AppMode) => modeAccents[mode].gradient,
} as const;

export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: { damping: 18, stiffness: 220 },
} as const;

export const THEME_STORAGE_KEYS = {
  preference: '@bully/themePreferenceV1',
  mode: '@bully/appModeV1',
} as const;

export function resolveColorScheme(
  preference: ThemePreference,
  systemScheme: ColorScheme | null | undefined
): ColorScheme {
  if (preference === 'system') {
    return systemScheme === 'light' ? 'light' : 'dark';
  }
  return preference;
}

export function buildThemeColors(scheme: ColorScheme, mode: AppMode): SemanticColors {
  const base = { ...semantic[scheme] };
  const accent = modeAccents[mode];
  return {
    ...base,
    accent: accent.primary,
    accentSecondary: accent.secondary,
    accentMuted: accent.muted,
    tabActive: scheme === 'dark' ? accent.primary : accent.primary,
  };
}

export type ResolvedTheme = {
  scheme: ColorScheme;
  preference: ThemePreference;
  mode: AppMode;
  modeAccent: ModeAccent;
  colors: SemanticColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  fonts: typeof fontFamilies;
  elevation: typeof elevation;
  gradients: typeof gradients;
  motion: typeof motion;
};

export function createResolvedTheme(
  scheme: ColorScheme,
  preference: ThemePreference,
  mode: AppMode
): ResolvedTheme {
  return {
    scheme,
    preference,
    mode,
    modeAccent: modeAccents[mode],
    colors: buildThemeColors(scheme, mode),
    spacing,
    radii,
    typography,
    fonts: fontFamilies,
    elevation,
    gradients,
    motion,
  };
}
