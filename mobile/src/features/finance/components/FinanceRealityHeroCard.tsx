import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { colors, spacing, borderRadius, typography } = theme;

interface FinanceRealityHeroCardProps {
  message: string;
  accentColor: string;
  surfaceColor?: string;
  messageColor?: string;
  palette?: AppearancePalette;
  isDark?: boolean;
}

/**
 * Money-mode reality check: strong hierarchy, subtle entrance + accent glow.
 */
export function FinanceRealityHeroCard({
  message,
  accentColor,
  surfaceColor,
  messageColor,
  palette,
  isDark,
}: FinanceRealityHeroCardProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [message, opacity, translateY]);

  const glow =
    Platform.OS === 'ios'
      ? {
          shadowColor: accentColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.28,
          shadowRadius: 14,
        }
      : { elevation: 6 };

  const msg = messageColor ?? colors.text;

  const framed =
    palette != null && isDark != null ? (
      <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark} radius={borderRadius.xl}>
        <View style={styles.rowFrame}>
          <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
          <View style={styles.inner}>
            <Text style={[styles.label, { color: accentColor }]}>REALITY CHECK</Text>
            <Text style={[styles.message, { color: msg }]}>{message}</Text>
          </View>
        </View>
      </ModeAccentCard>
    ) : (
      <View
        style={[
          styles.card,
          {
            borderColor: `${accentColor}66`,
            backgroundColor: surfaceColor ?? colors.surfaceElevated,
          },
        ]}
      >
        <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
        <View style={styles.inner}>
          <Text style={[styles.label, { color: accentColor }]}>REALITY CHECK</Text>
          <Text style={[styles.message, { color: msg }]}>{message}</Text>
        </View>
      </View>
    );

  return (
    <Animated.View
      style={[
        styles.outer,
        glow,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      {framed}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    marginBottom: spacing.md,
  },
  card: {
    flexDirection: 'row',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowFrame: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  accentBar: {
    width: 5,
  },
  inner: {
    flex: 1,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingLeft: spacing.md,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
    letterSpacing: 1.2,
  },
  message: {
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.2,
  },
});
