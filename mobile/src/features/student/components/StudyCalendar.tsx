/**
 * StudyCalendar — single-day planner navigator with deadline list.
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. Prop contract preserved.
 * TODO: Replace single-day shifter with a swipeable week strip + month grid
 *       heatmap in a future step.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppCard } from '@/components/primitives';
import type { Deadline } from '@/features/student/services/deadlineStorage';
import type { DayStudyData } from '@/features/student/services/studyProgressStorage';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  accentColor: string;
  palette: AppearancePalette;
  getSessionsForDate: (date: Date) => DayStudyData;
  tasksCountForSelectedDay: number;
  deadlinesForSelectedDay: Deadline[];
};

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}

export function StudyCalendar({
  selectedDate,
  onSelectDate,
  accentColor,
  getSessionsForDate,
  tasksCountForSelectedDay,
  deadlinesForSelectedDay,
}: Props) {
  const theme = useTheme();
  const sessions = getSessionsForDate(selectedDate).sessions;

  const shiftDay = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    onSelectDate(d);
  };

  const dateLabel = selectedDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const todayChip = isToday(selectedDate);

  return (
    <AppCard variant="default" padding={theme.spacing.md}>
      <View style={styles.header}>
        <Pressable
          hitSlop={12}
          onPress={() => shiftDay(-1)}
          style={({ pressed }) => [
            styles.navBtn,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.borderLight,
            },
            pressed && styles.pressed,
          ]}
          accessibilityLabel="Previous day"
        >
          <MaterialIcons name="chevron-left" size={20} color={accentColor} />
        </Pressable>

        <View style={styles.dateBlock}>
          {todayChip ? (
            <View
              style={[
                styles.todayChip,
                { backgroundColor: `${accentColor}22`, borderColor: accentColor },
              ]}
            >
              <Text
                style={[
                  theme.typography.label,
                  { color: accentColor, fontSize: 10 },
                ]}
              >
                TODAY
              </Text>
            </View>
          ) : null}
          <Text
            style={[
              theme.typography.h2,
              { color: theme.colors.text, marginTop: todayChip ? 4 : 0 },
            ]}
            numberOfLines={1}
          >
            {dateLabel}
          </Text>
        </View>

        <Pressable
          hitSlop={12}
          onPress={() => shiftDay(1)}
          style={({ pressed }) => [
            styles.navBtn,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.borderLight,
            },
            pressed && styles.pressed,
          ]}
          accessibilityLabel="Next day"
        >
          <MaterialIcons name="chevron-right" size={20} color={accentColor} />
        </Pressable>
      </View>

      <View style={styles.statRow}>
        <StatPill
          icon="timer"
          accentColor={accentColor}
          label="sessions"
          value={sessions}
        />
        <StatPill
          icon="checklist"
          accentColor={accentColor}
          label="tasks"
          value={tasksCountForSelectedDay}
        />
        <StatPill
          icon="event"
          accentColor={accentColor}
          label="deadlines"
          value={deadlinesForSelectedDay.length}
        />
      </View>

      {deadlinesForSelectedDay.length > 0 ? (
        <View
          style={[
            styles.deadlines,
            { borderTopColor: theme.colors.borderLight },
          ]}
        >
          <Text
            style={[
              theme.typography.label,
              { color: accentColor, marginBottom: 6 },
            ]}
          >
            DUE ON THIS DAY
          </Text>
          {deadlinesForSelectedDay.map((d) => (
            <View key={d.id} style={styles.deadlineRow}>
              <View
                style={[
                  styles.deadlineDot,
                  { backgroundColor: accentColor },
                ]}
              />
              <View style={styles.deadlineText}>
                <Text
                  style={[
                    theme.typography.bodyStrong,
                    { color: theme.colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {d.title}
                </Text>
                {d.note ? (
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {d.note}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
          ]}
        >
          Nothing due. Use the silence.
        </Text>
      )}
    </AppCard>
  );
}

function StatPill({
  icon,
  accentColor,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  accentColor: string;
  label: string;
  value: number;
}) {
  const theme = useTheme();
  const active = value > 0;
  return (
    <View
      style={[
        statStyles.pill,
        {
          backgroundColor: active
            ? `${accentColor}1f`
            : theme.colors.surfaceElevated,
          borderColor: active ? accentColor : theme.colors.borderLight,
        },
      ]}
    >
      <MaterialIcons
        name={icon}
        size={14}
        color={active ? accentColor : theme.colors.textMuted}
      />
      <Text
        style={[
          theme.typography.captionStrong,
          { color: active ? accentColor : theme.colors.text },
        ]}
      >
        {value}
      </Text>
      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textMuted, fontSize: 11 },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBlock: {
    flex: 1,
    alignItems: 'center',
  },
  todayChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.85,
  },
  statRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  deadlines: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deadlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  deadlineText: {
    flex: 1,
    minWidth: 0,
  },
});

const statStyles = StyleSheet.create({
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});

export default StudyCalendar;
