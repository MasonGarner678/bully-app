import { Platform, type ViewStyle } from 'react-native';

/** Soft floating surface — layered, not harsh. */
export function getCardShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return isDark
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.38,
          shadowRadius: 14,
        }
      : {
          shadowColor: '#1e293b',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.07,
          shadowRadius: 22,
        };
  }
  if (Platform.OS === 'android') {
    return { elevation: isDark ? 6 : 4 };
  }
  return {};
}

/** Primary / hero cards — slightly stronger lift. */
export function getPrimaryCardShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return isDark
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.42,
          shadowRadius: 18,
        }
      : {
          shadowColor: '#334155',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.09,
          shadowRadius: 28,
        };
  }
  if (Platform.OS === 'android') {
    return { elevation: isDark ? 8 : 5 };
  }
  return {};
}

/** Floating tab bar / hero chips — soft lift like reference mockups */
export function getFloatingShellShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return {
      shadowColor: isDark ? '#000' : '#0f172a',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDark ? 0.35 : 0.12,
      shadowRadius: 20,
    };
  }
  if (Platform.OS === 'android') {
    return { elevation: isDark ? 14 : 10 };
  }
  return {};
}
