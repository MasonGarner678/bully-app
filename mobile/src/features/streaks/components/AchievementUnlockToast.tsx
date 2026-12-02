import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { theme } from '@/shared/theme/theme';
import { logger } from '@/shared/services/logger';

const { spacing, borderRadius, typography } = theme;

export type AchievementToastPayload = {
  headline: string;
  taunt?: string;
  variant: 'unlock' | 'warn';
};

type Props = {
  payload: AchievementToastPayload | null;
  onDismiss: () => void;
};

/**
 * Top banner for unlocks / streak drops — scale + glow, auto-dismiss.
 */
export function AchievementUnlockToast({ payload, onDismiss }: Props) {
  const { palette } = useAppearance();
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-12)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    if (!payload) return;

    opacity.setValue(0);
    translateY.setValue(-12);
    scale.setValue(0.92);

    void Haptics.notificationAsync(
      payload.variant === 'unlock'
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning
    ).catch((error) => logger.debug('achievementUnlockToast.haptics', error));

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
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();

    const t = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => onDismiss());
    }, payload.variant === 'unlock' ? 3400 : 3000);

    return () => clearTimeout(t);
  }, [payload, opacity, translateY, scale, onDismiss]);

  if (!payload) return null;

  const glow =
    payload.variant === 'unlock'
      ? palette.tabActive
      : palette.textSecondary;

  const kicker = payload.variant === 'unlock' ? 'UNLOCKED' : 'STREAK';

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
            borderColor: payload.variant === 'unlock' ? palette.borderLight : palette.border,
            transform: [{ scale }],
            shadowColor: glow,
            shadowOpacity: payload.variant === 'unlock' ? 0.45 : 0.25,
            shadowRadius: payload.variant === 'unlock' ? 18 : 12,
            shadowOffset: { width: 0, height: 0 },
            elevation: payload.variant === 'unlock' ? 10 : 8,
          },
        ]}
      >
        <Text style={[styles.kicker, { color: palette.textMuted }]}>{kicker}</Text>
        <Text style={[styles.body, { color: palette.text }]} numberOfLines={2}>
          {payload.headline}
        </Text>
        {payload.taunt ? (
          <Text style={[styles.taunt, { color: palette.textSecondary }]} numberOfLines={2}>
            {payload.taunt}
          </Text>
        ) : null}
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
  taunt: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
});
