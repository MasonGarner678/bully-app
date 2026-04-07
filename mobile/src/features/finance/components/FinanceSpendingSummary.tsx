import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

interface FinanceSpendingSummaryProps {
  spentWeek: number;
  spentMonth: number;
  topCategoryLabel: string | null;
  transactionCountMonth: number;
  accentColor: string;
}

export function FinanceSpendingSummary({
  spentWeek,
  spentMonth,
  topCategoryLabel,
  transactionCountMonth,
  accentColor,
}: FinanceSpendingSummaryProps) {
  return (
    <View style={[styles.card, cardShadow]}>
      <Text style={[styles.title, { color: accentColor }]}>SPENDING SUMMARY</Text>
      <View style={styles.row}>
        <Text style={styles.label}>This week</Text>
        <Text style={styles.value}>{money(spentWeek)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>This month</Text>
        <Text style={styles.value}>{money(spentMonth)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Top category</Text>
        <Text style={styles.value}>{topCategoryLabel ?? '—'}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Transactions (month)</Text>
        <Text style={styles.value}>{transactionCountMonth}</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
        <View
          style={[
            styles.barFill,
            {
              width: spentMonth > 0 ? '100%' : '0%',
              backgroundColor: accentColor,
              opacity: spentMonth > 0 ? 0.35 : 0,
            },
          ]}
        />
      </View>
      <Text style={styles.hint}>More charts later. For now, the numbers don’t lie.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  title: { ...typography.label, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  label: { ...typography.caption, color: colors.textSecondary },
  value: { ...typography.bodyStrong, color: colors.text },
  barTrack: {
    height: 6,
    borderRadius: borderRadius.full,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
});
