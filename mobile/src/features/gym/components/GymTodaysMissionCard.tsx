import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getPrimaryCardShadow } from '@/shared/theme/cardElevation';
import type { WorkoutDnaRow } from '@/features/gym/data/workoutDnaMap';
import { WorkoutDnaStrip } from '@/features/gym/components/WorkoutDnaStrip';

const { spacing, borderRadius, typography } = theme;

export type GymTodaysMissionCardProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  /** Plan name for selected calendar day (e.g. Push). */
  dayPlanName?: string;
  workoutName: string;
  missionSubtitle?: string;
  workoutFocus?: string;
  mainMuscleFocus?: string;
  estimatedMinutes?: number;
  exerciseCount: number;
  hasActiveSession: boolean;
  canStart: boolean;
  streakProtected: boolean;
  workoutKind?: 'standard' | 'custom' | 'recovery' | 'rest' | 'benchmark';
  dnaRows?: WorkoutDnaRow[];
  onStart: () => void;
  onSwitchPlan?: () => void;
  onEditPlan?: () => void;
  onRecoveryOption?: () => void;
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
  missionSubtitle,
  workoutFocus,
  mainMuscleFocus,
  estimatedMinutes = 0,
  exerciseCount,
  hasActiveSession,
  canStart,
  streakProtected,
  workoutKind = 'standard',
  dnaRows = [],
  onStart,
  onSwitchPlan,
  onEditPlan,
  onRecoveryOption,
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
      {missionSubtitle ? (
        <Text style={[styles.subtitle, { color: accentColor }]} numberOfLines={2}>
          {missionSubtitle}
        </Text>
      ) : null}
      {workoutFocus ? (
        <Text style={[styles.focus, { color: palette.textSecondary }]} numberOfLines={2}>
          {workoutFocus}
        </Text>
      ) : null}
      <View style={styles.metaGrid}>
        <View style={styles.metaChip}>
          <MaterialIcons name="fitness-center" size={15} color={accentColor} />
          <Text style={[styles.metaChipText, { color: palette.textSecondary }]}>
            {mainMuscleFocus ?? 'Full body focus'}
          </Text>
        </View>
        <View style={styles.metaChip}>
          <MaterialIcons name="schedule" size={15} color={accentColor} />
          <Text style={[styles.metaChipText, { color: palette.textSecondary }]}>
            {estimatedMinutes > 0 ? `~${estimatedMinutes} min` : 'Open-ended'}
          </Text>
        </View>
        <View style={styles.metaChip}>
          <MaterialIcons
            name={streakProtected ? 'local-fire-department' : 'hourglass-empty'}
            size={15}
            color={accentColor}
          />
          <Text style={[styles.metaChipText, { color: palette.textSecondary }]}>
            {streakProtected ? 'Preserves streak' : 'Does not preserve streak'}
          </Text>
        </View>
        <View style={styles.metaChip}>
          <MaterialIcons
            name={
              workoutKind === 'rest'
                ? 'hotel'
                : workoutKind === 'recovery'
                  ? 'self-improvement'
                  : workoutKind === 'custom'
                    ? 'tune'
                    : workoutKind === 'benchmark'
                      ? 'military-tech'
                      : 'sports-gymnastics'
            }
            size={15}
            color={accentColor}
          />
          <Text style={[styles.metaChipText, { color: palette.textSecondary }]}>
            {workoutKind}
          </Text>
        </View>
      </View>
      <Text style={[styles.meta, { color: palette.textMuted }]}>
        {exerciseCount === 0
          ? 'Add exercises to your custom workout to start.'
          : `${exerciseCount} exercise${exerciseCount === 1 ? '' : 's'} queued`}
      </Text>
      {dnaRows.length > 0 ? (
        <WorkoutDnaStrip rows={dnaRows} accentColor={accentColor} palette={palette} />
      ) : null}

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
        <>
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
            <Text style={[styles.ctaLabel, { color: onAccent }]}>Start Mission</Text>
          </Pressable>
          <View style={styles.secondaryActions}>
            {onSwitchPlan ? (
              <Pressable onPress={onSwitchPlan} style={styles.secondaryAction}>
                <MaterialIcons name="swap-horiz" size={18} color={palette.textSecondary} />
                <Text style={[styles.secondaryActionText, { color: palette.textSecondary }]}>Switch plan</Text>
              </Pressable>
            ) : null}
            {onEditPlan ? (
              <Pressable onPress={onEditPlan} style={styles.secondaryAction}>
                <MaterialIcons name="edit" size={18} color={palette.textSecondary} />
                <Text style={[styles.secondaryActionText, { color: palette.textSecondary }]}>Edit plan</Text>
              </Pressable>
            ) : null}
            {onRecoveryOption ? (
              <Pressable onPress={onRecoveryOption} style={styles.secondaryAction}>
                <MaterialIcons name="self-improvement" size={18} color={palette.textSecondary} />
                <Text style={[styles.secondaryActionText, { color: palette.textSecondary }]}>Recovery option</Text>
              </Pressable>
            ) : null}
          </View>
        </>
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
  subtitle: {
    ...typography.captionStrong,
  },
  focus: {
    ...typography.body,
    marginTop: 2,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaChipText: {
    ...typography.caption,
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
  secondaryActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xs,
  },
  secondaryActionText: {
    ...typography.captionStrong,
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
