import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { theme } from '@/lib/theme';
import { ProgressBar } from '@/components/ui/ProgressBar';

const { colors, spacing, typography, borderRadius } = theme;

type Props = {
  score: number;
  statusLabel: string;
  accentColor: string;
  /** Focus-mode checklist streak (days); pairs score with existing streak system. */
  streakDays: number;
  weeklyAverage: number | null;
  /** Fires once when score just increased; cleared via onConsumeIncrease */
  didIncrease: boolean;
  onConsumeIncrease?: () => void;
};

export function DisciplineScoreStrip({
  score,
  statusLabel,
  accentColor,
  streakDays,
  weeklyAverage,
  didIncrease,
  onConsumeIncrease,
}: Props) {
  const glow = useRef(new Animated.Value(0)).current;
  const running = useRef(false);

  useEffect(() => {
    if (!didIncrease || running.current) return;
    running.current = true;
    glow.setValue(0);
    Animated.sequence([
      Animated.timing(glow, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(glow, {
        toValue: 0,
        duration: 520,
        easing: Easing.in(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(() => {
      running.current = false;
      onConsumeIncrease?.();
    });
  }, [didIncrease, glow, onConsumeIncrease]);

  const borderColor = glow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, accentColor],
  });

  return (
    <Animated.View style={[styles.wrap, { borderColor }]}>
      <View style={styles.row}>
        <Text style={styles.title}>Discipline Score</Text>
        <Text style={[styles.score, { color: accentColor }]}>{score}</Text>
      </View>
      <ProgressBar progress={score} height={4} fillColor={accentColor} style={styles.bar} />
      <View style={styles.metaRow}>
        <Text style={styles.status}>
          {statusLabel}
          {streakDays > 0 ? ` · ${streakDays}d streak` : ''}
        </Text>
        {weeklyAverage != null && (
          <Text style={styles.weekAvg}>7d avg {weeklyAverage}</Text>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surfaceElevated,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.captionStrong,
    color: colors.textSecondary,
    letterSpacing: 0.8,
  },
  score: {
    ...typography.h2,
    fontVariant: ['tabular-nums'],
  },
  bar: {
    marginBottom: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  status: {
    ...typography.caption,
    color: colors.textMuted,
    flex: 1,
  },
  weekAvg: {
    ...typography.caption,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
