/**
 * Reusable hero gradient colors per mode. Soft, dark, premium fade.
 * Gym: red/orange. Finance: green. Student: blue. Others: subtle accent.
 */

import type { ModeId } from '@/data/modes';

const PAGE_BACKGROUND = '#0a0a0b';

/** [topColor, bottomColor] for LinearGradient. Bottom blends into page background. */
export function getHeroGradientColors(modeId: ModeId | null | undefined): [string, string] {
  switch (modeId) {
    case 'gym':
      return ['#2d1515', PAGE_BACKGROUND]; // soft red/orange fade
    case 'money':
      return ['#0d1f0d', PAGE_BACKGROUND]; // dark green fade
    case 'school':
      return ['#0f1a2e', PAGE_BACKGROUND]; // electric blue tint, dark base
    default:
      return ['#141014', PAGE_BACKGROUND];
  }
}
