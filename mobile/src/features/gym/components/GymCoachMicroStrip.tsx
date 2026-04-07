import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

const { spacing, borderRadius, typography } = theme;

type Props = {
  palette: AppearancePalette;
  accentColor: string;
  streakDays: number;
  completedWorkoutsAllTime: number;
  /** Completed sessions logged in the last 7 days. */
  weeklyCompletions: number;
};

/** Small coach-facing stats — no charts; reinforces momentum. */
export function GymCoachMicroStrip({
  palette,
  accentColor,
  streakDays,
  completedWorkoutsAllTime,
  weeklyCompletions,
}: Props) {
  return (
    <View style={[styles.wrap, { borderColor: palette.border, backgroundColor: palette.surfaceElevated }]}>
      <View style={styles.cell}>
        <MaterialIcons name="local-fire-department" size={16} color={accentColor} />
        <Text style={[styles.value, { color: palette.text }]}>{streakDays}d</Text>
        <Text style={[styles.caption, { color: palette.textMuted }]}>streak</Text>
      </View>
      <View style={[styles.divider, { backgroundColor: palette.border }]} />
      <View style={styles.cell}>
        <MaterialIcons name="date-range" size={16} color={accentColor} />
        <Text style={[styles.value, { color: palette.text }]}>{weeklyCompletions}</Text>
        <Text style={[styles.caption, { color: palette.textMuted }]}>7d</Text>
      </View>
      <View style={[styles.divider, { backgroundColor: palette.border }]} />
      <View style={styles.cell}>
        <MaterialIcons name="fitness-center" size={16} color={accentColor} />
        <Text style={[styles.value, { color: palette.text }]}>{completedWorkoutsAllTime}</Text>
        <Text style={[styles.caption, { color: palette.textMuted }]}>all</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  cell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  divider: { width: 1, height: 28 },
  value: { ...typography.bodyStrong },
  caption: { ...typography.caption },
});
