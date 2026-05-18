/**
 * GymCoachMicroStrip — compact coach pulse (streak / this week / all-time).
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. Prop contract preserved.
 * TODO: Pipe AI coach micro-copy from Gym OS analytics.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard } from '@/components/primitives';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  palette: AppearancePalette;
  accentColor: string;
  streakDays: number;
  completedWorkoutsAllTime: number;
  weeklyCompletions: number;
};

function coachLine(streakDays: number, weekly: number, all: number): string {
  if (weekly === 0 && all === 0) return 'Stop talking. Train.';
  if (weekly === 0) return 'Zero sessions this week. Muscles already noticed.';
  if (weekly === 1) return 'One session in. Stack two more before the week dies.';
  if (weekly === 2) return 'Two down. One more session = a winning week.';
  if (weekly >= 3 && streakDays >= 7) return 'Locked in. Boring wins again.';
  if (weekly >= 3) return 'Strong week. Don\u2019t coast tomorrow.';
  return 'Show up. That\u2019s the rep.';
}

export function GymCoachMicroStrip({
  accentColor,
  streakDays,
  completedWorkoutsAllTime,
  weeklyCompletions,
}: Props) {
  const theme = useTheme();
  const cells: Array<{
    icon: React.ComponentProps<typeof MaterialIcons>['name'];
    value: string;
    label: string;
  }> = [
    {
      icon: 'local-fire-department',
      value: String(streakDays),
      label: 'streak',
    },
    {
      icon: 'event-available',
      value: String(weeklyCompletions),
      label: 'this wk',
    },
    {
      icon: 'military-tech',
      value: String(completedWorkoutsAllTime),
      label: 'all-time',
    },
  ];

  return (
    <AppCard variant="default" padding={theme.spacing.md} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={[styles.kickerWrap, { backgroundColor: `${accentColor}1f` }]}>
          <MaterialIcons name="fitness-center" size={12} color={accentColor} />
          <Text style={[theme.typography.label, { color: accentColor, fontSize: 10 }]}>
            COACH
          </Text>
        </View>
        <Text
          style={[
            theme.typography.captionStrong,
            { color: theme.colors.textSecondary, flex: 1 },
          ]}
          numberOfLines={2}
        >
          {coachLine(streakDays, weeklyCompletions, completedWorkoutsAllTime)}
        </Text>
      </View>
      <View style={styles.cellRow}>
        {cells.map((c, idx) => {
          const active = Number(c.value) > 0;
          return (
            <View
              key={c.label}
              style={[
                styles.cell,
                {
                  backgroundColor: active
                    ? `${accentColor}14`
                    : theme.colors.surfaceElevated,
                  borderColor: active ? `${accentColor}55` : theme.colors.borderLight,
                },
                idx === 0 && styles.cellFirst,
                idx === cells.length - 1 && styles.cellLast,
              ]}
            >
              <MaterialIcons
                name={c.icon}
                size={14}
                color={active ? accentColor : theme.colors.textMuted}
              />
              <Text
                style={[
                  theme.typography.h3,
                  {
                    color: active ? accentColor : theme.colors.text,
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {c.value}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textMuted, fontSize: 11 },
                ]}
              >
                {c.label}
              </Text>
            </View>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  kickerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cellRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cellFirst: {},
  cellLast: {},
});

export default GymCoachMicroStrip;
