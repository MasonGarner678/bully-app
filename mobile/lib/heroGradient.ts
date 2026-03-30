/**
 * Reusable hero gradient colors per mode. Soft, dark, premium fade.
 * Gym: red/orange. Finance: green. Student: blue. Others: subtle accent.
 */

import type { ModeId } from '@/data/modes';

/** [topColor, bottomColor] for LinearGradient. Bottom blends into page background. */
export function getHeroGradientColors(
  modeId: ModeId | null | undefined,
  isDark: boolean
): [string, string] {
  const pageBg = isDark ? '#0a0a0b' : '#f4f4f5';
  switch (modeId) {
    case 'gym':
      return isDark ? ['#2d1515', pageBg] : ['#fef2f2', pageBg];
    case 'money':
      return isDark ? ['#0d1f0d', pageBg] : ['#f0fdf4', pageBg];
    case 'school':
      return isDark ? ['#0f1a2e', pageBg] : ['#eff6ff', pageBg];
    default:
      return isDark ? ['#141014', pageBg] : ['#faf5ff', pageBg];
  }
}
