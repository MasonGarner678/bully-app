import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppearance } from '@/contexts/AppearanceContext';
import { theme } from '@/lib/theme';

const { spacing, borderRadius, typography } = theme;

type Props = {
  message: string | null;
  onDismiss: () => void;
};

/**
 * Subtle top banner for new unlocks — short glow + slide, auto-dismiss.
 */
export function AchievementUnlockToast({ message, onDismiss }: Props) {
  const { palette } = useAppearance();
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-12)).current;

  useEffect(() => {
    if (!message) return;

    opacity.setValue(0);
    translateY.setValue(-12);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 8,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    const t = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => onDismiss());
    }, 3200);

    return () => clearTimeout(t);
  }, [message, opacity, translateY, onDismiss]);

  if (!message) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          paddingTop: insets.top + spacing.sm,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Animated.View
        style={[
          styles.inner,
          {
            backgroundColor: palette.surfaceElevated,
            borderColor: palette.borderLight,
          },
        ]}
      >
        <Text style={[styles.kicker, { color: palette.textMuted }]}>UNLOCKED</Text>
        <Text style={[styles.body, { color: palette.text }]} numberOfLines={2}>
          {message}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    top: 0,
    zIndex: 9999,
    alignItems: 'center',
  },
  inner: {
    maxWidth: 420,
    width: '100%',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  kicker: {
    ...typography.label,
    marginBottom: spacing.xs,
    letterSpacing: 1.2,
  },
  body: {
    ...typography.bodyStrong,
    textAlign: 'center',
  },
});
