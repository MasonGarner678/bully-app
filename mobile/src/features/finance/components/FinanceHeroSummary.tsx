import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

const { spacing, typography, borderRadius } = theme;

function daysLeftInMonthIncludingToday(): number {
  const d = new Date();
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return last - d.getDate() + 1;
}

function fmt(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

type Props = {
  palette: AppearancePalette;
  accentColor: string;
  monthlyCap: number;
  spentMonth: number;
  remaining: number;
  percentUsed: number;
};

/**
 * Compact budget readout under the Reality Check (finance hero).
 */
export function FinanceHeroSummary({
  palette,
  accentColor,
  monthlyCap,
  spentMonth,
  remaining,
  percentUsed,
}: Props) {
  const daysLeft = Math.max(1, daysLeftInMonthIncludingToday());
  const perDay = remaining > 0 ? remaining / daysLeft : 0;
  const paceColor =
    percentUsed >= 100 ? '#ef4444' : percentUsed >= 85 ? '#eab308' : accentColor;

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: palette.surfaceElevated,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={[styles.k, { color: palette.textMuted }]}>Budget</Text>
          <Text style={[styles.v, { color: palette.text }]}>{fmt(monthlyCap)}</Text>
        </View>
        <View style={[styles.col, styles.mid]}>
          <Text style={[styles.k, { color: palette.textMuted }]}>Spent</Text>
          <Text style={[styles.v, { color: palette.text }]}>{fmt(spentMonth)}</Text>
        </View>
        <View style={[styles.col, styles.right]}>
          <Text style={[styles.k, { color: palette.textMuted }]}>Left</Text>
          <Text style={[styles.v, { color: paceColor }]}>{fmt(remaining)}</Text>
        </View>
      </View>
      <Text style={[styles.daily, { color: palette.textSecondary }]}>
        ~{fmt(perDay)} left per day <Text style={{ color: palette.textMuted }}>(this month)</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  col: { flex: 1, minWidth: 0 },
  mid: { alignItems: 'center' },
  right: { alignItems: 'flex-end' },
  k: { ...typography.caption, marginBottom: 2 },
  v: { ...typography.bodyStrong, fontVariant: ['tabular-nums'] },
  daily: {
    ...typography.caption,
    marginTop: 2,
  },
});
