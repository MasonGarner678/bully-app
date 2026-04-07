import { theme } from '@/shared/theme/theme';
import { hexToRgba } from '@/shared/theme/colorUtils';

const { colors } = theme;

export type BudgetPaceKey = 'on_track' | 'tight' | 'overspending';

/** Softer fills in light with high-contrast text; translucent in dark (existing feel). */
export function getBudgetPaceSurfaces(
  isDark: boolean,
  key: BudgetPaceKey
): { borderColor: string; backgroundColor: string; textColor: string } {
  if (isDark) {
    if (key === 'on_track') {
      return {
        borderColor: `${colors.success}55`,
        backgroundColor: `${colors.success}12`,
        textColor: colors.success,
      };
    }
    if (key === 'tight') {
      return {
        borderColor: `${colors.warning}55`,
        backgroundColor: `${colors.warning}14`,
        textColor: colors.warning,
      };
    }
    return {
      borderColor: `${colors.error}55`,
      backgroundColor: `${colors.error}12`,
      textColor: colors.error,
    };
  }
  if (key === 'on_track') {
    return {
      borderColor: hexToRgba(colors.success, 0.38),
      backgroundColor: hexToRgba(colors.success, 0.16),
      textColor: '#15803d',
    };
  }
  if (key === 'tight') {
    return {
      borderColor: hexToRgba(colors.warning, 0.42),
      backgroundColor: hexToRgba(colors.warning, 0.18),
      textColor: '#a16207',
    };
  }
  return {
    borderColor: hexToRgba(colors.error, 0.42),
    backgroundColor: hexToRgba(colors.error, 0.14),
    textColor: '#b91c1c',
  };
}
