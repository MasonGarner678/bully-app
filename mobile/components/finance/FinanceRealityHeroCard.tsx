import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography } = theme;

interface FinanceRealityHeroCardProps {
  message: string;
  accentColor: string;
  surfaceColor?: string;
  messageColor?: string;
}

/**
 * Money-mode reality check: strong hierarchy, subtle entrance + accent glow.
 */
export function FinanceRealityHeroCard({
  message,
  accentColor,
  surfaceColor,
  messageColor,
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
          <Text style={[styles.message, { color: messageColor ?? colors.text }]}>{message}</Text>
        </View>
      </View>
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
