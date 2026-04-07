/**
 * Hero gradients: multi-stop blends (reference: vibrant app showcases) while
 * staying mode-true — gym (ember + teal hint), money (green + cyan), school (indigo + violet).
 */

import type { ModeId } from '@/shared/data/modes';

const PAGE_BG_DARK = '#0a0a0b';
const PAGE_BG_LIGHT = '#f4f4f6';

/** Complementary “energy” accent for blooms and mid gradient stops. */
export function getHeroSecondaryAccent(modeId: ModeId | null | undefined, isDark: boolean): string {
  switch (modeId) {
    case 'gym':
      return isDark ? '#2dd4bf' : '#14b8a6';
    case 'money':
      return isDark ? '#22d3ee' : '#06b6d4';
    case 'school':
      return isDark ? '#a78bfa' : '#8b5cf6';
    default:
      return isDark ? '#38bdf8' : '#0ea5e9';
  }
}

export type HeroGradientSpec = {
  colors: readonly [string, string, string];
  /** Stops for a 3-color vertical fade */
  locations: readonly [number, number, number];
};

/**
 * Rich vertical blend: bold top → complementary mid → page background.
 */
export function getHeroGradientSpec(
  modeId: ModeId | null | undefined,
  isDark: boolean
): HeroGradientSpec {
  const bottom = isDark ? PAGE_BG_DARK : PAGE_BG_LIGHT;
  switch (modeId) {
    case 'gym':
      return isDark
        ? {
            colors: ['#4a1820', '#1a2f2c', bottom],
            locations: [0, 0.42, 1],
          }
        : {
            colors: ['#fecdd3', '#d1fae5', bottom],
            locations: [0, 0.48, 1],
          };
    case 'money':
      return isDark
        ? {
            colors: ['#0f3d24', '#0c2832', bottom],
            locations: [0, 0.45, 1],
          }
        : {
            colors: ['#bbf7d0', '#cffafe', bottom],
            locations: [0, 0.5, 1],
          };
    case 'school':
      return isDark
        ? {
            colors: ['#1e1b4b', '#0c2744', bottom],
            locations: [0, 0.45, 1],
          }
        : {
            colors: ['#e0e7ff', '#dbeafe', bottom],
            locations: [0, 0.5, 1],
          };
    default:
      return isDark
        ? {
            colors: ['#2d1f3d', '#121820', bottom],
            locations: [0, 0.45, 1],
          }
        : {
            colors: ['#f3e8ff', '#fae8ff', bottom],
            locations: [0, 0.52, 1],
          };
  }
}

/** @deprecated Use getHeroGradientSpec + locations for richer blends */
export function getHeroGradientColors(
  modeId: ModeId | null | undefined,
  isDark: boolean
): [string, string] {
  const { colors } = getHeroGradientSpec(modeId, isDark);
  return [colors[0], colors[2]];
}
