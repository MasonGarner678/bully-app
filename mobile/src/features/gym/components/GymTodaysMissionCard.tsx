import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getPrimaryCardShadow } from '@/shared/theme/cardElevation';

const { spacing, borderRadius, typography } = theme;

export type GymTodaysMissionCardProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  /** Plan name for selected calendar day (e.g. Push). */
  dayPlanName?: string;
  workoutName: string;
  workoutFocus?: string;
  exerciseCount: number;
  hasActiveSession: boolean;
  canStart: boolean;
  onStart: () => void;
};

/**
 * Gym home anchor: one clear mission + primary start — distinct from generic accent cards.
 */
export function GymTodaysMissionCard({
  palette,
  accentColor,
  isDark,
  dayPlanName,
  workoutName,
  workoutFocus,
  exerciseCount,
  hasActiveSession,
  canStart,
  onStart,
}: GymTodaysMissionCardProps) {
  const lift = getPrimaryCardShadow(isDark);
  const onAccent = '#fafafa';

  return (
    <View
      style={[
        styles.shell,
        {
          backgroundColor: palette.surfaceElevated,
          borderColor: hasActiveSession ? accentColor : palette.border,
        },
        lift,
        hasActiveSession && styles.shellActive,
      ]}
    >
      <View style={styles.kickerRow}>
        <Text style={[styles.kicker, { color: accentColor }]}>TODAY&apos;S MISSION</Text>
        {dayPlanName ? (
          <View style={[styles.planPill, { borderColor: `${accentColor}55` }]}>
            <Text style={[styles.planPillText, { color: palette.textSecondary }]} numberOfLines={1}>
              {dayPlanName}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
        {workoutName}
      </Text>
      {workoutFocus ? (
        <Text style={[styles.focus, { color: palette.textSecondary }]} numberOfLines={2}>
          {workoutFocus}
        </Text>
      ) : null}
      <Text style={[styles.meta, { color: palette.textMuted }]}>
        {exerciseCount === 0
          ? 'Add exercises to your custom workout to start.'
          : `${exerciseCount} exercise${exerciseCount === 1 ? '' : 's'} queued`}
      </Text>

      {hasActiveSession ? (
        <View style={[styles.liveRow, { backgroundColor: `${accentColor}18` }]}>
          <View style={styles.liveRowTop}>
            <View style={[styles.liveDot, { backgroundColor: accentColor }]} />
            <Text style={[styles.liveLabel, { color: accentColor }]}>Session in progress</Text>
          </View>
          <Text style={[styles.liveHint, { color: palette.textSecondary }]}>
            Finish in the workout panel below.
          </Text>
        </View>
      ) : (
        <Pressable
          onPress={onStart}
          disabled={!canStart}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: accentColor, opacity: !canStart ? 0.45 : pressed ? 0.9 : 1 },
            pressed && canStart && styles.ctaPressed,
          ]}
        >
          <MaterialIcons name="play-arrow" size={22} color={onAccent} />
          <Text style={[styles.ctaLabel, { color: onAccent }]}>Start today&apos;s workout</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: borderRadius.xxl,
    borderWidth: 1,
    padding: spacing.cardPad,
    gap: spacing.sm,
  },
  shellActive: {
    borderWidth: 1.5,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kicker: {
    ...typography.label,
    letterSpacing: 1.2,
    fontSize: 11,
  },
  planPill: {
    maxWidth: '48%',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  planPillText: {
    ...typography.captionStrong,
  },
  title: {
    ...typography.h2,
    marginTop: spacing.xs,
  },
  focus: {
    ...typography.body,
    marginTop: 2,
  },
  meta: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  cta: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: borderRadius.xl,
  },
  ctaPressed: {
    transform: [{ scale: 0.985 }],
  },
  ctaLabel: {
    ...typography.bodyStrong,
    fontSize: 16,
  },
  liveRow: {
    marginTop: spacing.md,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  liveRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveLabel: {
    ...typography.bodyStrong,
  },
  liveHint: {
    ...typography.caption,
  },
});
