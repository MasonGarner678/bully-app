/**
 * Bully app design system.
 * Dark, bold, sharp, motivating. Charcoal/black base with strong accents.
 * Premium startup feel: clear hierarchy, generous spacing, subtle depth.
 */

import { Platform } from 'react-native';

export const colors = {
  // Backgrounds
  background: '#0a0a0b',
  surface: '#121214',
  surfaceElevated: '#1a1a1d',
  card: '#161618',

  // Text hierarchy
  text: '#fafafa',
  textSecondary: '#a1a1aa',
  textMuted: '#71717a',

  // Accents (mode colors will override for emphasis)
  accent: '#e11d48',
  accentMuted: '#be123c',
  success: '#22c55e',
  warning: '#eab308',
  error: '#ef4444',

  // Borders and dividers
  border: '#27272a',
  borderLight: '#3f3f46',

  // Tab bar
  tabBar: '#0c0c0e',
  tabBarBorder: '#1f1f23',
  tabActive: '#fafafa',
  tabInactive: '#52525b',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  /** Section spacing for clear visual rhythm */
  section: 28,
  /** Home screen horizontal gutter (premium mobile rhythm) */
  screenX: 20,
  /** Inside soft cards */
  cardPad: 18,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  /** Primary card corners — soft, modern */
  xxl: 28,
  full: 9999,
} as const;

/** Subtle elevation for cards (iOS shadow + Android elevation) */
export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
  },
  android: { elevation: 4 },
  default: {},
});

export const typography = {
  hero: {
    fontSize: 32,
    fontWeight: '800' as const,
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  h1: {
    fontSize: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
    lineHeight: 32,
  },
  h2: {
    fontSize: 20,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
    lineHeight: 26,
  },
  h3: {
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodyStrong: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  captionStrong: {
    fontSize: 13,
    fontWeight: '600' as const,
    lineHeight: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
    lineHeight: 14,
  },
} as const;

export const theme = { colors, spacing, borderRadius, typography, cardShadow } as const;
export type Theme = typeof theme;
