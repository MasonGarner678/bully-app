import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, borderRadius, typography } = theme;

export interface WeeklyPlannerProps {
  /** Selected date in the current week (defaults to today). */
  selectedDate: Date;
  /** Called when user taps a different day. */
  onSelectDate: (date: Date) => void;
  /** Accent color for active day and indicators. */
  accentColor: string;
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

export function WeeklyPlanner({ selectedDate, onSelectDate, accentColor }: WeeklyPlannerProps) {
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
          return (
            <Pressable
              key={index}
              onPress={() => onSelectDate(date)}
              style={({ pressed }) => [
                styles.dayPill,
                selected && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
                pressed && !selected && styles.dayPressed,
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  selected && { color: accentColor },
                ]}
              >
                {DAY_LABELS[date.getDay()]}
              </Text>
              <Text style={[styles.dayNumber, selected && { color: colors.text }]}>
                {date.getDate()}
              </Text>
              {selected && <View style={[styles.dot, { backgroundColor: accentColor }]} />}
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
    width: 48,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: colors.text,
  },
  dot: {
    marginTop: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});

