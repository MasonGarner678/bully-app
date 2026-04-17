import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';

const { spacing, borderRadius, typography } = theme;

export type StudentStatusStripProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  sessionsThisWeek: number;
  /** Rough minutes = sessions * 25 */
  estMinutesWeek: number;
  overdueDeadlines: number;
  dueSoonCount: number;
  studyStreakDays: number;
};

export function StudentStatusStrip({
  palette,
  accentColor,
  isDark,
  sessionsThisWeek,
  estMinutesWeek,
  overdueDeadlines,
  dueSoonCount,
  studyStreakDays,
}: StudentStatusStripProps) {
  const lift = getCardShadow(isDark);
  const cells = [
    { icon: 'event-repeat' as const, label: 'Streak', value: String(studyStreakDays) },
    { icon: 'timer' as const, label: 'Week ~min', value: String(estMinutesWeek) },
    { icon: 'assignment-late' as const, label: 'Overdue', value: String(overdueDeadlines) },
    { icon: 'alarm' as const, label: 'Due 3d', value: String(dueSoonCount) },
    { icon: 'fitness-center' as const, label: 'Sessions/wk', value: String(sessionsThisWeek) },
  ];

  return (
    <View style={[styles.wrap, { borderColor: palette.border, backgroundColor: palette.card }, lift]}>
      {cells.map((c) => (
        <View key={c.label} style={styles.cell}>
          <MaterialIcons name={c.icon} size={14} color={accentColor} />
          <Text style={[styles.val, { color: palette.text }]} numberOfLines={1}>
            {c.value}
          </Text>
          <Text style={[styles.cap, { color: palette.textMuted }]} numberOfLines={1}>
            {c.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  cell: {
    width: '18%',
    minWidth: 56,
    alignItems: 'center',
    gap: 2,
  },
  val: {
    ...typography.captionStrong,
    fontVariant: ['tabular-nums'],
  },
  cap: {
    ...typography.caption,
    fontSize: 9,
    textAlign: 'center',
  },
});
