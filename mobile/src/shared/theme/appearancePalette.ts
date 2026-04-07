/**
 * Light (default) vs dark shell colors. Mode accent colors stay unchanged.
 */

export type AppearanceMode = 'light' | 'dark';

export type AppearancePalette = {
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
};

export const darkPalette: AppearancePalette = {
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
};

/** Soft layered light shell — breathable, not flat white everywhere */
export const lightPalette: AppearancePalette = {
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
};

export function getPalette(mode: AppearanceMode): AppearancePalette {
  return mode === 'dark' ? darkPalette : lightPalette;
}
