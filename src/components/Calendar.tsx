import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors, spacing, typography, borderRadius } from '@/theme/colors';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getDaysInMonth(year: number, month: number): { date: string; label: number; isCurrentMonth: boolean }[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = first.getDay();
  const days: { date: string; label: number; isCurrentMonth: boolean }[] = [];

  for (let i = 0; i < startPad; i++) {
    const d = new Date(year, month, -startPad + i + 1);
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.getDate(),
      isCurrentMonth: false,
    });
  }
  for (let d = 1; d <= last.getDate(); d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({ date: dateStr, label: d, isCurrentMonth: true });
  }
  const remaining = 42 - days.length;
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, month + 1, i);
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.getDate(),
      isCurrentMonth: false,
    });
  }
  return days;
}

interface CalendarProps {
  markedDates?: string[];
  onSelectDate?: (date: string) => void;
  selectedDate?: string;
}

export function Calendar({ markedDates = [], onSelectDate, selectedDate }: CalendarProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const today = now.toISOString().slice(0, 10);
  const days = getDaysInMonth(year, month);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={prevMonth} style={styles.arrow}>
          <Text style={styles.arrowText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{MONTHS[month]} {year}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.arrow}>
          <Text style={styles.arrowText}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label) => (
          <Text key={label} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {days.map((day, index) => {
          const isMarked = markedDates.includes(day.date);
          const isSelected = selectedDate === day.date;
          const isToday = day.date === today;
          return (
            <TouchableOpacity
              key={day.date + index}
              onPress={() => onSelectDate?.(day.date)}
              style={[
                styles.day,
                !day.isCurrentMonth && styles.dayOtherMonth,
                isMarked && styles.dayMarked,
                isSelected && styles.daySelected,
                isToday && !isSelected && styles.dayToday,
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  !day.isCurrentMonth && styles.dayTextOther,
                  (isSelected || isMarked) && styles.dayTextHighlight,
                ]}
              >
                {day.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  arrow: {
    padding: spacing.sm,
  },
  arrowText: {
    fontSize: 24,
    color: colors.primary,
    fontWeight: '700',
  },
  monthTitle: {
    ...typography.subtitle,
    color: colors.text,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    ...typography.label,
    color: colors.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  day: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.sm,
  },
  dayOtherMonth: {
    opacity: 0.4,
  },
  dayMarked: {
    backgroundColor: colors.success + '30',
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  dayText: {
    ...typography.body,
    color: colors.text,
  },
  dayTextOther: {
    color: colors.textSecondary,
  },
  dayTextHighlight: {
    color: '#fff',
    fontWeight: '600',
  },
});
