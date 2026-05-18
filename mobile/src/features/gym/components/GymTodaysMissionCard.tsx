/**
 * GymTodaysMissionCard — gym home anchor. One clear mission, primary CTA, and
 * supporting meta. Rebuilt on `@/components/primitives` + `@/theme`. Prop
 * contract preserved.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AppButton,
  AppCard,
} from '@/components/primitives';
import { WorkoutDnaStrip } from '@/features/gym/components/WorkoutDnaStrip';
import type { WorkoutDnaRow } from '@/features/gym/data/workoutDnaMap';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

export type GymTodaysMissionCardProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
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

function workoutKindIcon(
  k: GymTodaysMissionCardProps['workoutKind']
): React.ComponentProps<typeof MaterialIcons>['name'] {
  switch (k) {
    case 'rest':
      return 'hotel';
    case 'recovery':
      return 'self-improvement';
    case 'custom':
      return 'tune';
    case 'benchmark':
      return 'military-tech';
    default:
      return 'sports-gymnastics';
  }
}

export function GymTodaysMissionCard({
  palette: _palette,
  accentColor,
  isDark: _isDark,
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
  const theme = useTheme();

  return (
    <AppCard
      variant="elevated"
      style={[
        styles.card,
        hasActiveSession && {
          borderColor: accentColor,
          shadowColor: accentColor,
          shadowOpacity: 0.4,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 0 },
        },
      ]}
    >
      <View style={styles.kickerRow}>
        <View style={[styles.kickerPill, { backgroundColor: `${accentColor}1f` }]}>
          <MaterialIcons name="bolt" size={12} color={accentColor} />
          <Text
            style={[
              theme.typography.label,
              { color: accentColor, fontSize: 10, letterSpacing: 1.2 },
            ]}
          >
            TODAY&apos;S MISSION
          </Text>
        </View>
        {dayPlanName ? (
          <View
            style={[
              styles.planPill,
              {
                borderColor: `${accentColor}55`,
                backgroundColor: theme.colors.surfaceElevated,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.captionStrong,
                { color: theme.colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {dayPlanName}
            </Text>
          </View>
        ) : null}
      </View>

      <Text
        style={[
          theme.typography.h1,
          { color: theme.colors.text, marginTop: 6 },
        ]}
        numberOfLines={2}
      >
        {workoutName}
      </Text>
      {missionSubtitle ? (
        <Text
          style={[
            theme.typography.captionStrong,
            { color: accentColor, marginTop: 4 },
          ]}
          numberOfLines={2}
        >
          {missionSubtitle}
        </Text>
      ) : null}
      {workoutFocus ? (
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: 4 },
          ]}
          numberOfLines={2}
        >
          {workoutFocus}
        </Text>
      ) : null}

      <View style={styles.metaGrid}>
        <MetaChip
          icon="fitness-center"
          accentColor={accentColor}
          label={mainMuscleFocus ?? 'Full body focus'}
        />
        <MetaChip
          icon="schedule"
          accentColor={accentColor}
          label={estimatedMinutes > 0 ? `~${estimatedMinutes} min` : 'Open-ended'}
        />
        <MetaChip
          icon={streakProtected ? 'local-fire-department' : 'hourglass-empty'}
          accentColor={accentColor}
          label={streakProtected ? 'Preserves streak' : 'No streak credit'}
        />
        <MetaChip
          icon={workoutKindIcon(workoutKind)}
          accentColor={accentColor}
          label={workoutKind}
        />
      </View>

      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textMuted, marginTop: 6 },
        ]}
      >
        {exerciseCount === 0
          ? 'Add exercises to your custom workout to start.'
          : `${exerciseCount} exercise${exerciseCount === 1 ? '' : 's'} queued`}
      </Text>

      {dnaRows.length > 0 ? (
        <WorkoutDnaStrip rows={dnaRows} accentColor={accentColor} palette={_palette} />
      ) : null}

      {hasActiveSession ? (
        <View
          style={[
            styles.liveRow,
            { backgroundColor: `${accentColor}1a`, borderColor: `${accentColor}55` },
          ]}
        >
          <View style={styles.liveDotRow}>
            <View style={[styles.liveDot, { backgroundColor: accentColor }]} />
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: accentColor },
              ]}
            >
              Session in progress
            </Text>
          </View>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            Finish in the workout panel below — quitting writes a story.
          </Text>
        </View>
      ) : (
        <>
          <AppButton
            variant="primary"
            size="lg"
            fullWidth
            disabled={!canStart}
            onPress={onStart}
            iconLeft={
              <MaterialIcons name="play-arrow" size={22} color="#fafafa" />
            }
            hapticStrength="heavy"
            style={styles.cta}
          >
            Start mission
          </AppButton>
          {(onSwitchPlan || onEditPlan || onRecoveryOption) && (
            <View style={styles.secondaryActions}>
              {onSwitchPlan ? (
                <SecondaryAction
                  icon="swap-horiz"
                  label="Switch plan"
                  onPress={onSwitchPlan}
                />
              ) : null}
              {onEditPlan ? (
                <SecondaryAction
                  icon="edit"
                  label="Edit plan"
                  onPress={onEditPlan}
                />
              ) : null}
              {onRecoveryOption ? (
                <SecondaryAction
                  icon="self-improvement"
                  label="Recovery"
                  onPress={onRecoveryOption}
                />
              ) : null}
            </View>
          )}
        </>
      )}
    </AppCard>
  );
}

function MetaChip({
  icon,
  accentColor,
  label,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  accentColor: string;
  label: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.metaChip,
        {
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.borderLight,
        },
      ]}
    >
      <MaterialIcons name={icon} size={14} color={accentColor} />
      <Text
        style={[
          theme.typography.captionStrong,
          { color: theme.colors.text },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

function SecondaryAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondaryAction,
        pressed && styles.pressed,
      ]}
    >
      <MaterialIcons name={icon} size={16} color={theme.colors.textSecondary} />
      <Text
        style={[
          theme.typography.captionStrong,
          { color: theme.colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  planPill: {
    maxWidth: '50%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveRow: {
    marginTop: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cta: {
    marginTop: 14,
  },
  secondaryActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 10,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.7,
  },
});

export default GymTodaysMissionCard;
