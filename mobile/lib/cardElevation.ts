import { Platform, type ViewStyle } from 'react-native';

/** Premium card shadow: strong depth in dark, soft lift in light. */
export function getCardShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return isDark
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.32,
          shadowRadius: 10,
        }
      : {
          shadowColor: '#0a0a12',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.09,
          shadowRadius: 18,
        };
  }
  if (Platform.OS === 'android') {
    return { elevation: isDark ? 5 : 3 };
  }
  return {};
}
