/**
 * Finance home body — single-screen loop: log → see impact → get coached → repeat.
 *
 * TODO: PLUS FEATURE - AI financial assistant ("Can I afford this?")
 * TODO: PLUS FEATURE - predictive cash flow
 * TODO: PLUS FEATURE - auto categorization (AI)
 * TODO: PLUS FEATURE - smart recommendations
 * TODO: PLUS FEATURE - bank syncing (@/shared/services/bank — TODO: integrate Plaid)
 * TODO: PLUS FEATURE - automated savings rules
 * TODO: PLUS FEATURE - subscription cancellation tools
 */

import React, { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { BudgetCard } from '@/features/finance/components/BudgetCard';
import { FinanceTrainerQuickActions } from '@/features/finance/components/FinanceTrainerQuickActions';
import { FinanceSpendingBreakdown } from '@/features/finance/components/FinanceSpendingBreakdown';
import { FinanceSubscriptionsSection } from '@/features/finance/components/FinanceSubscriptionsSection';
import { BankOptionalCard } from '@/features/finance/components/BankOptionalCard';
import { HomeSectionGroup } from '@/features/dashboard/components/HomeSectionGroup';
import { theme } from '@/shared/theme/theme';
import { darkPalette } from '@/shared/theme/appearancePalette';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { currentMonthPrefix } from '@/features/finance/services/financeMetrics';
import type { ExpenseEntry } from '@/features/finance/types/finance';

const { spacing, typography } = theme;

interface FinanceTrainerSectionProps {
  accentColor: string;
  showBankCard?: boolean;
  palette?: AppearancePalette;
  isDark?: boolean;
}

export function FinanceTrainerSection({
  accentColor,
  showBankCard = true,
  palette = darkPalette,
  isDark = true,
}: FinanceTrainerSectionProps) {
  const router = useRouter();
  const {
    state,
    derived,
    loading,
    categoryName,
    deleteExpense,
    refresh,
    setMonthlyBudget,
    addExpense,
    deleteSubscription,
  } = useFinance();

  const animateKey = `${state?.expenses.length ?? 0}-${Math.round((derived?.spentMonth ?? 0) * 100)}`;

  const suggestedCategoryIds = useMemo(() => {
    if (!state) return [];
    const prefix = currentMonthPrefix();
    const map = new Map<string, number>();
    for (const e of state.expenses) {
      if (!e.date.startsWith(prefix)) continue;
      map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id]) => id);
  }, [state]);

  const recentForRepeat = useMemo(() => {
    if (!state) return [];
    return [...state.expenses]
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      })
      .slice(0, 5);
  }, [state]);

  const onRepeatExpense = useCallback(
    async (template: ExpenseEntry) => {
      const today = getTodayDateStr();
      await addExpense({
        amount: template.amount,
        categoryId: template.categoryId,
        description: template.description,
        date: today,
        tag: template.tag ?? null,
      });
      await refresh();
    },
    [addExpense, refresh]
  );

  if (loading || !state || !derived) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={accentColor} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HomeSectionGroup
        title="Quick actions"
        subtitle="Log first — shame later."
        accentColor={accentColor}
        palette={palette}
      >
        <FinanceTrainerQuickActions
          accentColor={accentColor}
          palette={palette}
          isDark={isDark}
          showHeading={false}
          onAddExpense={() => router.push('/finance/add-expense' as never)}
          onAddIncome={() => router.push('/finance/add-income' as never)}
          recentExpenses={recentForRepeat}
          onRepeatExpense={onRepeatExpense}
          suggestedCategoryIds={suggestedCategoryIds}
          categoryLabel={categoryName}
          onSuggestCategory={(categoryId) =>
            router.push(`/finance/add-expense?categoryId=${encodeURIComponent(categoryId)}` as never)
          }
          secondary={[
            { key: 'in', label: 'Check In', icon: 'how-to-reg', onPress: () => router.push('/finance/check-in' as never) },
            { key: 'goals', label: 'Goals', icon: 'flag', onPress: () => router.push('/finance/budget' as never) },
            {
              key: 'shop',
              label: 'List',
              icon: 'shopping-bag',
              onPress: () => router.push('/finance/shopping-list' as never),
            },
          ]}
        />
        <Pressable
          onPress={() => router.push('/finance/transactions' as never)}
          style={({ pressed }) => [styles.historyLink, pressed && { opacity: 0.88 }]}
        >
          <Text style={[styles.historyLinkText, { color: accentColor }]}>Full transaction history</Text>
          <MaterialIcons name="chevron-right" size={20} color={accentColor} />
        </Pressable>
      </HomeSectionGroup>

      <HomeSectionGroup
        title="Budget"
        subtitle="Edit the cap here — no extra navigation."
        accentColor={accentColor}
        palette={palette}
      >
        <BudgetCard
          monthlyBudget={state.budget.monthlyTotal}
          spent={derived.spentMonth}
          remaining={derived.remaining}
          percentUsed={derived.percentUsed}
          accentColor={accentColor}
          animateKey={animateKey}
          palette={palette}
          isDark={isDark}
          onSaveMonthlyBudget={async (n) => {
            await setMonthlyBudget(n);
            await refresh();
          }}
        />
        <Text style={[styles.incomeNote, { color: palette.textSecondary }]}>
          Income logged this month:{' '}
          <Text style={[styles.incomeStrong, { color: palette.text }]}>
            {derived.incomeThisMonth.toLocaleString(undefined, {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            })}
          </Text>
        </Text>
      </HomeSectionGroup>

      <HomeSectionGroup
        title="Spending breakdown"
        subtitle="Where it went — keep it simple."
        accentColor={accentColor}
        palette={palette}
      >
        <FinanceSpendingBreakdown
          expenses={state.expenses}
          categoryLabel={categoryName}
          accentColor={accentColor}
          palette={palette}
        />
      </HomeSectionGroup>

      <HomeSectionGroup title="Subscriptions" accentColor={accentColor} palette={palette}>
        <FinanceSubscriptionsSection
          subscriptions={state.subscriptions}
          accentColor={accentColor}
          palette={palette}
          isDark={isDark}
          onDelete={async (id) => {
            await deleteSubscription(id);
            await refresh();
          }}
        />
      </HomeSectionGroup>

      {showBankCard ? (
        <View style={styles.bankBottom}>
          {/* TODO: integrate Plaid — BankOptionalCard → Link flow; TODO: auto categorize transactions */}
          <BankOptionalCard accentColor={accentColor} palette={palette} isDark={isDark} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
    gap: 22,
  },
  loading: {
    marginTop: spacing.section,
    padding: spacing.xl,
    alignItems: 'center',
  },
  incomeNote: { ...typography.caption },
  incomeStrong: { ...typography.captionStrong },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: 4,
    marginTop: spacing.sm,
  },
  historyLinkText: { ...typography.bodyStrong },
  bankBottom: { marginTop: spacing.xs },
});
