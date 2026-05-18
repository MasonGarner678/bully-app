/**
 * StreakRing — circular progress ring for streaks / scores.
 *
 * No-SVG fallback by default: a track ring + accent dot positioned along the
 * circumference at the progress angle, with center label/sublabel. This avoids
 * adding `react-native-svg` as a dependency. If SVG ever lands in the project,
 * a future revision can replace the dot with a true arc.
 *
 * Example:
 *   <StreakRing value={5} max={7} label="5" sublabel="day streak" />
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export type StreakRingProps = {
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  label?: string;
  sublabel?: string;
  trackColor?: string;
  accentColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

export function StreakRing({
  value,
  max = 7,
  size = 120,
  thickness = 8,
  label,
  sublabel,
  trackColor,
  accentColor,
  style,
  testID,
}: StreakRingProps) {
  const theme = useTheme();
  const progress = clamp01(max <= 0 ? 0 : value / max);

  const resolvedTrack = trackColor ?? theme.colors.borderLight;
  const resolvedAccent = accentColor ?? theme.colors.accent;

  const { dotX, dotY, dotSize } = useMemo(() => {
    const cx = size / 2;
    const cy = size / 2;
    const r = (size - thickness) / 2;
    const angle = (progress * 360 - 90) * (Math.PI / 180);
    const ds = Math.max(thickness * 1.6, 12);
    return {
      dotX: cx + r * Math.cos(angle) - ds / 2,
      dotY: cy + r * Math.sin(angle) - ds / 2,
      dotSize: ds,
    };
  }, [progress, size, thickness]);

  const resolvedLabel = label ?? String(value);

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size },
        style,
      ]}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(progress * 100), min: 0, max: 100 }}
      testID={testID}
    >
      {/* Track ring */}
      <View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: thickness,
            borderColor: resolvedTrack,
          },
        ]}
      />

      {/* Progress indicator dot positioned along circumference */}
      {progress > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: resolvedAccent,
              left: dotX,
              top: dotY,
              shadowColor: resolvedAccent,
              shadowOpacity: 0.6,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 0 },
              elevation: 4,
            },
          ]}
        />
      ) : null}

      {/* Center label */}
      <View style={styles.center} pointerEvents="none">
        <Text
          style={{
            ...theme.typography.hero,
            color: theme.colors.text,
            fontSize: Math.max(20, size * 0.28),
            lineHeight: Math.max(24, size * 0.32),
          }}
          numberOfLines={1}
        >
          {resolvedLabel}
        </Text>
        {sublabel ? (
          <Text
            style={{
              ...theme.typography.caption,
              color: theme.colors.textSecondary,
              marginTop: 2,
              textAlign: 'center',
            }}
            numberOfLines={1}
          >
            {sublabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
  },
  dot: {
    position: 'absolute',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default StreakRing;
