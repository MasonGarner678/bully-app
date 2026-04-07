import React from 'react';
import { View, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors } = theme;

interface ProgressRingProps {
  /** 0–100 */
  progress: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  fillColor?: string;
}

/**
 * Simple circular progress ring built with Views only (no SVG).
 * Uses the two-half technique to approximate a ring.
 */
export function ProgressRing({
  progress,
  size = 64,
  strokeWidth = 6,
  trackColor = '#27272a',
  fillColor = colors.accent,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  const rotation = (clamped / 100) * 360;

  const halfRotation = rotation > 180 ? 180 : rotation;
  const extraRotation = rotation > 180 ? rotation - 180 : 0;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: 'transparent',
        },
      ]}
    >
      {/* Track */}
      <View
        style={[
          styles.track,
          {
            borderWidth: strokeWidth,
            borderColor: trackColor,
            borderRadius: size / 2,
          },
        ]}
      />
      {/* First half */}
      <View
        style={[
          styles.halfWrapper,
          {
            width: size,
            height: size,
          },
        ]}
      >
        <View
          style={[
            styles.halfCircle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: strokeWidth,
              borderColor: fillColor,
              transform: [{ rotateZ: `${halfRotation}deg` }],
            },
          ]}
        />
      </View>
      {/* Second half (only for > 50%) */}
      {rotation > 180 && (
        <View
          style={[
            styles.halfWrapper,
            {
              width: size,
              height: size,
              transform: [{ rotateZ: '180deg' }],
            },
          ]}
        >
          <View
            style={[
              styles.halfCircle,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: strokeWidth,
                borderColor: fillColor,
                transform: [{ rotateZ: `${extraRotation}deg` }],
              },
            ]}
          />
        </View>
      )}
      {/* Inner hole */}
      <View
        style={[
          styles.inner,
          {
            width: size - strokeWidth * 2 - 4,
            height: size - strokeWidth * 2 - 4,
            borderRadius: (size - strokeWidth * 2 - 4) / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  track: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  halfWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  halfCircle: {
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  inner: {
    backgroundColor: colors.background,
  },
});

