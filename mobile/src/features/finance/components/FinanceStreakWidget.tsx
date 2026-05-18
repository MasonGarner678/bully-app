/** TODO: Finance-specific streak visuals. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { StreakWidget } from '@/features/streaks/components/StreakWidget';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

type Props = {
  current: number;
  best: number;
  lastCheckInDate: string | null;
  accentColor: string;
  compact?: boolean;
  palette?: AppearancePalette;
};

export function FinanceStreakWidget({ current, best, accentColor, palette }: Props) {
  if (!palette) {
    return (
      <View style={styles.fallback}>
        <Text style={{ color: accentColor }}>{current}d streak (best {best})</Text>
      </View>
    );
  }
  return <StreakWidget current={current} longest={best} accentColor={accentColor} palette={palette} />;
}

const styles = StyleSheet.create({ fallback: { padding: 8 } });
