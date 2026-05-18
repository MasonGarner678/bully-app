/** TODO: Week-over-week sparkline. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, typography } from '@/shared/theme/theme';

type Props = {
  spentToday: number;
  spentWeek: number;
  topCategoryLabel: string | null;
  paceLabel: string;
  accentColor: string;
};

export function FinanceTodayWeekSummary({
  spentToday,
  spentWeek,
  topCategoryLabel,
  paceLabel,
  accentColor,
}: Props) {
  const money = (n: number) =>
    n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  return (
    <View style={styles.wrap}>
      <Text style={[styles.line, { color: accentColor }]}>
        Today {money(spentToday)} · Week {money(spentWeek)}
      </Text>
      <Text style={styles.sub}>
        {topCategoryLabel ? `Top: ${topCategoryLabel} · ` : ''}
        Pace: {paceLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4, marginTop: spacing.sm },
  line: { ...typography.bodyStrong },
  sub: { ...typography.caption, color: '#71717a' },
});
