import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import type { WorkoutDnaRow } from '@/features/gym/data/workoutDnaMap';

const { spacing, borderRadius, typography } = theme;

type Props = {
  rows: WorkoutDnaRow[];
  accentColor: string;
  palette: AppearancePalette;
};

/**
 * Compact “workout DNA” — structure / muscle emphasis (presentation layer).
 */
export function WorkoutDnaStrip({ rows, accentColor, palette }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={[styles.kicker, { color: accentColor }]}>Workout DNA</Text>
      {rows.map((row, index) => (
        <View key={`${row.label}-${index}`} style={styles.row}>
          <Text style={[styles.label, { color: palette.textSecondary }]} numberOfLines={1}>
            {row.label}
          </Text>
          <View style={[styles.track, { backgroundColor: palette.border }]}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.round(row.emphasis * 100)}%`,
                  backgroundColor: accentColor,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  kicker: {
    ...typography.label,
    fontSize: 10,
    letterSpacing: 1,
  },
  row: {
    gap: 4,
  },
  label: {
    ...typography.captionStrong,
  },
  track: {
    height: 6,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: borderRadius.full,
  },
});
