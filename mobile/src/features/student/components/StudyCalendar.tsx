import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { darkPalette } from '@/shared/theme/appearancePalette';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import type { DayStudyData } from '@/features/student/services/studyProgressStorage';
import type { Deadline } from '@/features/student/services/deadlineStorage';

const { spacing, borderRadius, typography } = theme;

export interface StudyCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  accentColor: string;
  /** Shell colors for light / dark mode. */
  palette?: AppearancePalette;
  getSessionsForDate: (date: Date) => DayStudyData;
  /** Task count for the currently selected day (from checklist for that day). */
  tasksCountForSelectedDay: number;
  /** Deadlines falling on the selected day. */
  deadlinesForSelectedDay: Deadline[];
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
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

export function StudyCalendar({
  selectedDate,
  onSelectDate,
  accentColor,
  palette: paletteProp,
  getSessionsForDate,
  tasksCountForSelectedDay,
  deadlinesForSelectedDay,
}: StudyCalendarProps) {
  const p = paletteProp ?? darkPalette;
  const weekStart = startOfWeek(selectedDate);
  const days = React.useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return d;
    });
  }, [weekStart]);

  const deadlineCount = deadlinesForSelectedDay.length;
  const firstDeadline = deadlinesForSelectedDay[0];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.label, { color: p.textMuted }]}>Study Calendar</Text>
        <Text style={[styles.weekRange, { color: p.textSecondary }]}>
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
          const data = getSessionsForDate(date);
          const hasSessions = data.sessions > 0;
          return (
            <Pressable
              key={index}
              onPress={() => onSelectDate(date)}
              style={({ pressed }) => [
                styles.dayPill,
                {
                  borderColor: p.border,
                  backgroundColor: selected ? undefined : p.surface,
                },
                selected && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
                pressed && !selected && styles.dayPressed,
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  { color: selected ? accentColor : p.textMuted },
                ]}
              >
                {DAY_LABELS[date.getDay()]}
              </Text>
              <Text style={[styles.dayNumber, { color: p.text }]}>
                {date.getDate()}
              </Text>
              {hasSessions && (
                <View style={[styles.sessionsDot, { backgroundColor: accentColor }]} />
              )}
              {selected && !hasSessions && (
                <View style={[styles.dot, { backgroundColor: accentColor }]} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={[styles.selectedDayInfo, { borderTopColor: p.border }]}>
        <Text style={[styles.summaryLabel, { color: accentColor }]}>
          {tasksCountForSelectedDay} task{tasksCountForSelectedDay === 1 ? '' : 's'}
          {deadlineCount > 0 && ` · ${deadlineCount} deadline${deadlineCount === 1 ? '' : 's'}`}
        </Text>
        {firstDeadline && (
          <Text style={[styles.previewLabel, { color: p.textSecondary }]} numberOfLines={1}>
            {firstDeadline.title}
          </Text>
        )}
      </View>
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
  },
  weekRange: {
    ...typography.caption,
  },
  daysRow: {
    gap: spacing.sm,
  },
  dayPill: {
    width: 48,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPressed: {
    opacity: 0.9,
  },
  dayLabel: {
    ...typography.captionStrong,
  },
  dayNumber: {
    ...typography.bodyStrong,
  },
  dot: {
    marginTop: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  sessionsDot: {
    marginTop: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  selectedDayInfo: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  summaryLabel: {
    ...typography.captionStrong,
  },
  previewLabel: {
    ...typography.caption,
    marginTop: 2,
  },
});
