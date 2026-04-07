import { View, Text, StyleSheet, type DimensionValue } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface BudgetHeroCardProps {
  monthlyBudget: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  accentColor: string;
}

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function BudgetHeroCard({
  monthlyBudget,
  spent,
  remaining,
  percentUsed,
  accentColor,
}: BudgetHeroCardProps) {
  const barWidth = `${Math.min(100, percentUsed)}%` as DimensionValue;
  return (
    <View style={[styles.card, cardShadow]}>
      <Text style={[styles.kicker, { color: accentColor }]}>THIS MONTH</Text>
      <Text style={styles.budgetLabel}>Budget</Text>
      <Text style={styles.heroAmount}>{money(monthlyBudget)}</Text>

      <View style={styles.row}>
        <View>
          <Text style={styles.smallLabel}>Spent</Text>
          <Text style={styles.rowValue}>{money(spent)}</Text>
        </View>
        <View style={styles.rowRight}>
          <Text style={styles.smallLabel}>Left</Text>
          <Text style={[styles.rowValue, { color: remaining > 0 ? colors.success : colors.error }]}>
            {money(remaining)}
          </Text>
        </View>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: barWidth, backgroundColor: accentColor }]} />
      </View>
      <Text style={styles.caption}>{percentUsed}% of budget used</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kicker: { ...typography.label, marginBottom: spacing.sm },
  budgetLabel: { ...typography.caption, color: colors.textSecondary },
  heroAmount: {
    ...typography.hero,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  rowRight: { alignItems: 'flex-end' },
  smallLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 4 },
  rowValue: { ...typography.h2, color: colors.text },
  track: {
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
});
