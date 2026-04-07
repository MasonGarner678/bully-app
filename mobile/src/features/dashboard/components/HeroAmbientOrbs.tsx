import { View, StyleSheet } from 'react-native';
import { hexToRgba } from '@/shared/theme/colorUtils';

type HeroAmbientOrbsProps = {
  accentColor: string;
  secondaryColor: string;
  isDark: boolean;
};

/**
 * Soft gradient “blobs” behind hero copy — playful depth without new deps.
 */
export function HeroAmbientOrbs({ accentColor, secondaryColor, isDark }: HeroAmbientOrbsProps) {
  const a = isDark ? 0.16 : 0.2;
  const b = isDark ? 0.12 : 0.16;
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View
        style={[
          styles.orb,
          styles.orbTopRight,
          { backgroundColor: hexToRgba(accentColor, a) },
        ]}
      />
      <View
        style={[
          styles.orb,
          styles.orbBottomLeft,
          { backgroundColor: hexToRgba(secondaryColor, b) },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbTopRight: {
    width: 160,
    height: 160,
    top: -36,
    right: -44,
  },
  orbBottomLeft: {
    width: 200,
    height: 200,
    bottom: -60,
    left: -70,
  },
});
