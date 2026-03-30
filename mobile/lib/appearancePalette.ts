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
  background: '#0a0a0b',
  surface: '#121214',
  surfaceElevated: '#1a1a1d',
  card: '#161618',
  text: '#fafafa',
  textSecondary: '#a1a1aa',
  textMuted: '#71717a',
  border: '#27272a',
  borderLight: '#3f3f46',
  tabBar: '#0c0c0e',
  tabBarBorder: '#1f1f23',
  tabActive: '#fafafa',
  tabInactive: '#52525b',
};

/** Default: soft off-white shell */
export const lightPalette: AppearancePalette = {
  background: '#f4f4f5',
  surface: '#fafafa',
  surfaceElevated: '#ffffff',
  card: '#ffffff',
  text: '#18181b',
  textSecondary: '#52525b',
  textMuted: '#71717a',
  border: '#e4e4e7',
  borderLight: '#d4d4d8',
  tabBar: '#fafafa',
  tabBarBorder: '#e4e4e7',
  tabActive: '#18181b',
  tabInactive: '#71717a',
};

export function getPalette(mode: AppearanceMode): AppearancePalette {
  return mode === 'dark' ? darkPalette : lightPalette;
}
