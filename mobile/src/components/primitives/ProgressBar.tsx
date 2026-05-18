/**
 * ProgressBar — animated horizontal progress bar.
 *
 * Uses React Native's built-in Animated (no Reanimated dependency).
 *
 * Example:
 *   <ProgressBar value={64} max={100} label="Discipline" />
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

export type ProgressBarProps = {
  value: number;
  max?: number;
  label?: string;
  showPercent?: boolean;
  height?: number;
  color?: string;
  trackColor?: string;
  animated?: boolean;
  durationMs?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercent = false,
  height = 8,
  color,
  trackColor,
  animated = true,
  durationMs,
  style,
  testID,
}: ProgressBarProps) {
  const theme = useTheme();
  const progress = clamp01(max <= 0 ? 0 : value / max);

  const anim = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    if (!animated) {
      anim.setValue(progress);
      return;
    }
    Animated.timing(anim, {
      toValue: progress,
      duration: durationMs ?? theme.motion.normal,
      useNativeDriver: false,
    }).start();
  }, [progress, animated, anim, durationMs, theme.motion.normal]);

  const resolvedColor = color ?? theme.colors.accent;
  const resolvedTrack = trackColor ?? theme.colors.border;

  const widthInterpolation = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={style}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(progress * 100), min: 0, max: 100 }}
      testID={testID}
    >
      {label || showPercent ? (
        <View style={styles.header}>
          {label ? (
            <Text
              style={{
                ...theme.typography.captionStrong,
                color: theme.colors.textSecondary,
              }}
              numberOfLines={1}
            >
              {label}
            </Text>
          ) : <View />}
          {showPercent ? (
            <Text
              style={{
                ...theme.typography.captionStrong,
                color: theme.colors.text,
              }}
            >
              {Math.round(progress * 100)}%
            </Text>
          ) : null}
        </View>
      ) : null}
      <View
        style={[
          styles.track,
          {
            height,
            borderRadius: height / 2,
            backgroundColor: resolvedTrack,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              width: widthInterpolation,
              backgroundColor: resolvedColor,
              borderRadius: height / 2,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  track: {
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    height: '100%',
  },
});

export default ProgressBar;
