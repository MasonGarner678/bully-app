import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { borderRadius as BR } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';
import { hexToRgba } from '@/lib/colorUtils';
import { getCardShadow } from '@/lib/cardElevation';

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
  radius = BR.lg,
  ringWidth = 2,
  style,
  innerStyle,
}: ModeAccentCardProps) {
  const outerR = radius + ringWidth;
  const grad = (
    isDark
      ? [
          hexToRgba(accentColor, 0.5),
          hexToRgba(accentColor, 0.08),
          hexToRgba(accentColor, 0.38),
        ]
      : [
          hexToRgba(accentColor, 0.44),
          hexToRgba(accentColor, 0.07),
          hexToRgba(accentColor, 0.3),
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
