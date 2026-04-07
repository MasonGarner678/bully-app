import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { borderRadius as BR } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { hexToRgba } from '@/shared/theme/colorUtils';
import { getCardShadow } from '@/shared/theme/cardElevation';

export type ModeAccentCardProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  children: React.ReactNode;
  radius?: number;
  ringWidth?: number;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
};

/**
 * Soft white (light) / charcoal (dark) inner surface with a subtle mode-hue gradient ring.
 */
export function ModeAccentCard({
  palette,
  accentColor,
  isDark,
  children,
  radius = BR.xxl,
  ringWidth = 1.5,
  style,
  innerStyle,
}: ModeAccentCardProps) {
  const outerR = radius + ringWidth;
  const grad = (
    isDark
      ? [
          hexToRgba(accentColor, 0.42),
          hexToRgba(accentColor, 0.06),
          hexToRgba(accentColor, 0.32),
        ]
      : [
          hexToRgba(accentColor, 0.32),
          hexToRgba(accentColor, 0.05),
          hexToRgba(accentColor, 0.22),
        ]
  ) as [string, string, string];

  return (
    <LinearGradient
      colors={grad}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: outerR, padding: ringWidth }, getCardShadow(isDark), style]}
    >
      <View
        style={[
          {
            borderRadius: radius,
            backgroundColor: palette.card,
            overflow: 'hidden',
          },
          innerStyle,
        ]}
      >
        {children}
      </View>
    </LinearGradient>
  );
}
