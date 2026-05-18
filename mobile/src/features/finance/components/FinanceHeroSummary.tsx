/** TODO: Rich hero budget bar. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { spacing, typography } from '@/shared/theme/theme';

type Props = {
  palette: AppearancePalette;
  accentColor: string;
  monthlyCap: number;
  spentMonth: number;
  remaining: number;
  percentUsed: number;
};

export function FinanceHeroSummary({
  palette,
  accentColor,
  monthlyCap,
  spentMonth,
  remaining,
  percentUsed,
}: Props) {
  const money = (n: number) =>
    n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  return (
    <View style={[styles.wrap, { borderColor: palette.border, backgroundColor: palette.surface }]}>
      <Text style={[styles.line, { color: palette.text }]}>
        {money(spentMonth)} / {money(monthlyCap)} · {money(remaining)} left
      </Text>
      <View style={[styles.track, { backgroundColor: palette.border }]}>
        <View style={[styles.fill, { width: `${Math.min(100, percentUsed)}%`, backgroundColor: accentColor }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.sm, padding: spacing.md, borderRadius: 10, borderWidth: 1, gap: spacing.sm },
  line: { ...typography.captionStrong },
  track: { height: 6, borderRadius: 99, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 99 },
});
