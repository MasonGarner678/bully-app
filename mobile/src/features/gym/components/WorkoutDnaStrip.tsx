/**
 * WorkoutDnaStrip — labeled emphasis bars for muscle/structure breakdown.
 *
 * Rebuilt to use the new `ProgressBar` primitive + `@/theme`. Prop contract
 * preserved.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/primitives';
import type { WorkoutDnaRow } from '@/features/gym/data/workoutDnaMap';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  rows: WorkoutDnaRow[];
  accentColor: string;
  palette: AppearancePalette;
};

export function WorkoutDnaStrip({ rows, accentColor }: Props) {
  const theme = useTheme();

  if (rows.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text
        style={[
          theme.typography.label,
          { color: accentColor, fontSize: 10, letterSpacing: 1.2 },
        ]}
      >
        WORKOUT DNA
      </Text>
      {rows.map((row, index) => (
        <View key={`${row.label}-${index}`} style={styles.row}>
          <View style={styles.headerRow}>
            <Text
              style={[
                theme.typography.captionStrong,
                { color: theme.colors.textSecondary, flex: 1 },
              ]}
              numberOfLines={1}
            >
              {row.label}
            </Text>
            <Text
              style={[
                theme.typography.captionStrong,
                {
                  color: theme.colors.text,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {Math.round(row.emphasis * 100)}%
            </Text>
          </View>
          <ProgressBar
            value={Math.round(row.emphasis * 100)}
            max={100}
            color={accentColor}
            trackColor={theme.colors.border}
            height={6}
            animated
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 14,
    marginBottom: 8,
    gap: 10,
  },
  row: {
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});

export default WorkoutDnaStrip;
