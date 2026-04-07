import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { ProgressBar } from '@/shared/ui/primitives/ProgressBar';

const { colors, spacing, typography, borderRadius } = theme;

type Props = {
  score: number;
  statusLabel: string;
  accentColor: string;
  surfaceColor?: string;
  baseBorderColor?: string;
  titleColor?: string;
  statusColor?: string;
  weekAvgColor?: string;
  trackColor?: string;
  /** Focus-mode checklist streak (days); pairs score with existing streak system. */
  streakDays: number;
  weeklyAverage: number | null;
  /** Fires once when score just increased; cleared via onConsumeIncrease */
  didIncrease: boolean;
  onConsumeIncrease?: () => void;
  /** Optional 7-day score spark (oldest → newest); null = no bar. */
  sparklineScores?: (number | null)[];
};

export function DisciplineScoreStrip({
  score,
  statusLabel,
  accentColor,
  streakDays,
  weeklyAverage,
  didIncrease,
  onConsumeIncrease,
  surfaceColor,
  baseBorderColor,
  titleColor,
  statusColor,
  weekAvgColor,
  trackColor,
  sparklineScores,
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

  const idleBorder = baseBorderColor ?? colors.border;
  const borderColor = glow.interpolate({
    inputRange: [0, 1],
    outputRange: [idleBorder, accentColor],
  });

  return (
    <Animated.View
      style={[
        styles.wrap,
        { borderColor, backgroundColor: surfaceColor ?? colors.surfaceElevated },
      ]}
    >
      <View style={styles.row}>
        <Text style={[styles.title, { color: titleColor ?? colors.textSecondary }]}>Discipline Score</Text>
        <Text style={[styles.score, { color: accentColor }]}>{score}</Text>
      </View>
      <ProgressBar
        progress={score}
        height={4}
        fillColor={accentColor}
        backgroundColor={trackColor ?? colors.border}
        style={styles.bar}
      />
      {sparklineScores && sparklineScores.length > 0 ? (
        <View style={styles.sparkRow}>
          {sparklineScores.map((v, i) => {
            const h = v == null ? 3 : Math.max(4, Math.round((v / 100) * 28));
            return (
              <View
                key={i}
                style={[
                  styles.sparkBar,
                  {
                    height: h,
                    backgroundColor: v == null ? (trackColor ?? colors.border) : accentColor,
                    opacity: v == null ? 0.35 : 0.85,
                  },
                ]}
              />
            );
          })}
        </View>
      ) : null}
      <View style={styles.metaRow}>
        <Text style={[styles.status, { color: statusColor ?? colors.textMuted }]}>
          {statusLabel}
          {streakDays > 0 ? ` · ${streakDays}d streak` : ''}
        </Text>
        {weeklyAverage != null && (
          <Text style={[styles.weekAvg, { color: weekAvgColor ?? colors.textMuted }]}>
            7d avg {weeklyAverage}
          </Text>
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
    letterSpacing: 0.8,
  },
  score: {
    ...typography.h2,
    fontVariant: ['tabular-nums'],
  },
  bar: {
    marginBottom: spacing.sm,
  },
  sparkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
    height: 32,
    marginBottom: spacing.sm,
    paddingHorizontal: 2,
  },
  sparkBar: {
    flex: 1,
    borderRadius: 3,
    minHeight: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  status: {
    ...typography.caption,
    flex: 1,
  },
  weekAvg: {
    ...typography.caption,
    fontVariant: ['tabular-nums'],
  },
});
