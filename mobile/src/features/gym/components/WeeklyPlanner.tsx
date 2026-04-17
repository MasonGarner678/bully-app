import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

const { colors, spacing, borderRadius, typography } = theme;

export type WeeklyPlannerDayState = {
  label: string;
  workoutName: string;
  status: 'active' | 'planned' | 'completed' | 'missed' | 'recovery' | 'rest';
};

export interface WeeklyPlannerProps {
  /** Selected date in the current week (defaults to today). */
  selectedDate: Date;
  /** Called when user taps a different day. */
  onSelectDate: (date: Date) => void;
  /** Accent color for active day and indicators. */
  accentColor: string;
  palette?: AppearancePalette;
  dayStates?: Record<string, WeeklyPlannerDayState>;
  onLongPressDate?: (date: Date) => void;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  const diff = d.getDate() - day; // start on Sunday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function WeeklyPlanner({
  selectedDate,
  onSelectDate,
  accentColor,
  palette,
  dayStates = {},
  onLongPressDate,
}: WeeklyPlannerProps) {
  const weekStart = startOfWeek(selectedDate);
  const days = React.useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return d;
    });
  }, [weekStart]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>This week</Text>
        <Text style={styles.weekRange}>
          {weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} –{' '}
          {days[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.daysRow}
      >
        {days.map((date, index) => {
          const selected = isSameDay(date, selectedDate);
          const dayKey = date.toISOString().slice(0, 10);
          const dayState = dayStates[dayKey];
          const statusColor =
            dayState?.status === 'completed'
              ? '#22c55e'
              : dayState?.status === 'missed'
                ? '#ef4444'
                : dayState?.status === 'recovery'
                  ? '#38bdf8'
                  : dayState?.status === 'rest'
                    ? '#a855f7'
                    : accentColor;
          return (
            <Pressable
              key={dayKey}
              onPress={() => onSelectDate(date)}
              onLongPress={onLongPressDate ? () => onLongPressDate(date) : undefined}
              style={({ pressed }) => [
                styles.dayPill,
                {
                  borderColor: palette?.border ?? colors.border,
                  backgroundColor: palette?.card ?? colors.card,
                },
                selected && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
                pressed && !selected && styles.dayPressed,
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  { color: palette?.textMuted ?? colors.textMuted },
                  selected && { color: accentColor },
                ]}
              >
                {DAY_LABELS[date.getDay()]}
              </Text>
              <Text style={[styles.dayNumber, { color: palette?.text ?? colors.text }, selected && { color: palette?.text ?? colors.text }]}>
                {date.getDate()}
              </Text>
              {dayState ? (
                <Text style={[styles.dayWorkoutLabel, { color: palette?.textSecondary ?? colors.textSecondary }]} numberOfLines={1}>
                  {dayState.label}
                </Text>
              ) : null}
              <View style={styles.indicatorRow}>
                <View style={[styles.dot, { backgroundColor: selected ? accentColor : statusColor }]} />
                {dayState ? (
                  <View style={[styles.statePill, { backgroundColor: `${statusColor}22`, borderColor: `${statusColor}55` }]}>
                    <Text style={[styles.statePillText, { color: statusColor }]} numberOfLines={1}>
                      {dayState.status}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
  },
  weekRange: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  daysRow: {
    gap: spacing.sm,
  },
  dayPill: {
    width: 86,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayPressed: {
    opacity: 0.9,
  },
  dayLabel: {
    ...typography.captionStrong,
    color: colors.textMuted,
  },
  dayNumber: {
    ...typography.bodyStrong,
  },
  dayWorkoutLabel: {
    ...typography.caption,
    fontSize: 11,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  statePill: {
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: 5,
    paddingVertical: 1,
    maxWidth: 64,
  },
  statePillText: {
    ...typography.captionStrong,
    fontSize: 9,
    textTransform: 'uppercase',
  },
});

