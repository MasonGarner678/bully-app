import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface FinanceDashboardSectionProps {
  accentColor: string;
}

type BudgetCategory = {
  id: string;
  label: string;
  planned: number;
  spent: number;
};

const TEMPLATE: BudgetCategory[] = [
  { id: 'housing', label: 'Housing', planned: 800, spent: 720 },
  { id: 'food', label: 'Food', planned: 400, spent: 260 },
  { id: 'transport', label: 'Transport', planned: 150, spent: 90 },
  { id: 'subscriptions', label: 'Subscriptions', planned: 80, spent: 60 },
  { id: 'fun', label: 'Fun', planned: 200, spent: 110 },
  { id: 'savings', label: 'Savings', planned: 300, spent: 300 },
  { id: 'debt', label: 'Debt payoff', planned: 250, spent: 200 },
];

export function FinanceDashboardSection({ accentColor }: FinanceDashboardSectionProps) {
  const totalPlanned = TEMPLATE.reduce((sum, c) => sum + c.planned, 0);
  const totalSpent = TEMPLATE.reduce((sum, c) => sum + c.spent, 0);
  const spentRate = totalPlanned === 0 ? 0 : Math.round((totalSpent / totalPlanned) * 100);

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>Budget overview</Text>
      <View style={styles.budgetCard}>
        <View style={styles.budgetRow}>
          <Text style={styles.budgetLabel}>Planned</Text>
          <Text style={styles.budgetValue}>${totalPlanned}</Text>
        </View>
        <View style={styles.budgetRow}>
          <Text style={styles.budgetLabel}>Spent</Text>
          <Text style={styles.budgetValue}>${totalSpent}</Text>
        </View>
        <View style={styles.chartBarTrack}>
          <View
            style={[
              styles.chartBarFill,
              {
                width: `${Math.min(100, spentRate)}%`,
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>
        <Text style={styles.chartCaption}>{spentRate}% of budget used</Text>
      </View>

      <View style={styles.categoriesCard}>
        <Text style={styles.subTitle}>Budget template</Text>
        {TEMPLATE.map((cat) => {
          const pct = cat.planned === 0 ? 0 : Math.round((cat.spent / cat.planned) * 100);
          return (
            <View key={cat.id} style={styles.categoryRow}>
              <View style={styles.categoryHeader}>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
                <Text style={styles.categoryAmount}>
                  ${cat.spent} / ${cat.planned}
                </Text>
              </View>
              <View style={styles.categoryTrack}>
                <View
                  style={[
                    styles.categoryFill,
                    {
                      width: `${Math.min(100, pct)}%`,
                      backgroundColor: pct > 100 ? colors.error : accentColor,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.shoppingCard}>
        <Text style={styles.subTitle}>Shopping list</Text>
        <Text style={styles.helperText}>Turn “I might buy this” into a plan before you swipe.</Text>
        <View style={styles.shoppingTagRow}>
          <View style={styles.shoppingTag}>
            <Text style={styles.shoppingTagText}>Groceries</Text>
          </View>
          <View style={styles.shoppingTag}>
            <Text style={styles.shoppingTagText}>Subscriptions</Text>
          </View>
          <View style={styles.shoppingTag}>
            <Text style={styles.shoppingTagText}>Impulse block</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.section,
    gap: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
  },
  budgetCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
    gap: spacing.sm,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  budgetLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  budgetValue: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  chartBarTrack: {
    marginTop: spacing.sm,
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  chartBarFill: {
    height: '100%',
    borderRadius: 999,
  },
  chartCaption: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  categoriesCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  subTitle: {
    ...typography.bodyStrong,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  categoryRow: {
    marginBottom: spacing.sm,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  categoryLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  categoryAmount: {
    ...typography.captionStrong,
    color: colors.text,
  },
  categoryTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  categoryFill: {
    height: '100%',
    borderRadius: 999,
  },
  shoppingCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  helperText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  shoppingTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  shoppingTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
  },
  shoppingTagText: {
    ...typography.captionStrong,
    color: colors.text,
  },
});

