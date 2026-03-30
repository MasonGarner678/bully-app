import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFinance } from '@/hooks/useFinance';
import { discretionarySpentThisMonth, buildFinanceInsights } from '@/lib/financeInsights';
import { BudgetTrainerCard } from '@/components/finance/BudgetTrainerCard';
import { FinanceTrainerQuickActions } from '@/components/finance/FinanceTrainerQuickActions';
import { FinanceInsightsCard } from '@/components/finance/FinanceInsightsCard';
import { FinanceWhyMattersRow } from '@/components/finance/FinanceWhyMattersRow';
import { FinanceTransactionRow } from '@/components/finance/FinanceTransactionRow';
import { BankOptionalCard } from '@/components/finance/BankOptionalCard';
import { ModeAccentCard } from '@/components/ui/ModeAccentCard';
import { theme } from '@/lib/theme';
import { darkPalette } from '@/lib/appearancePalette';
import type { AppearancePalette } from '@/lib/appearancePalette';

const { spacing, typography, borderRadius } = theme;

function ModeAccentListShell({
  palette,
  accentColor,
  isDark,
  children,
}: {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  children: React.ReactNode;
}) {
  return (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs }}>{children}</View>
    </ModeAccentCard>
  );
}

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

interface FinanceTrainerSectionProps {
  accentColor: string;
  showBankCard?: boolean;
  palette?: AppearancePalette;
  isDark?: boolean;
}

/**
 * Finance home body: budget first (hero card), then actions, coaching, discipline metric, recent, bank.
 */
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
  } = useFinance();

  const insightKey = useMemo(() => {
    if (!state || !derived) return '';
    const ins = buildFinanceInsights(state, derived.spentMonth);
    return `${derived.spentMonth}-${derived.percentUsed}-${state.streak.current}-${ins.lines.join('¦').slice(0, 120)}`;
  }, [state, derived]);

  if (loading || !state || !derived) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={accentColor} />
      </View>
    );
  }

  const recent = state.expenses
    .slice()
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    })
    .slice(0, 6);

  const insights = buildFinanceInsights(state, derived.spentMonth);
  const disc = discretionarySpentThisMonth(state.expenses);
  const animateKey = `${state.expenses.length}-${Math.round(derived.spentMonth * 100)}`;

  return (
    <View style={styles.container}>
      <BudgetTrainerCard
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

      <Pressable
        onPress={() => router.push('/finance/shopping-list' as never)}
        style={({ pressed }) => [
          styles.shoppingEntry,
          {
            backgroundColor: palette.card,
            borderColor: palette.border,
          },
          pressed && { opacity: 0.92 },
        ]}
      >
        <View style={[styles.shoppingIconWrap, { backgroundColor: `${accentColor}22` }]}>
          <MaterialIcons name="shopping-cart" size={22} color={accentColor} />
        </View>
        <View style={styles.shoppingEntryText}>
          <Text style={[styles.shoppingEntryTitle, { color: palette.text }]}>Shopping list</Text>
          <Text style={[styles.shoppingEntrySub, { color: palette.textSecondary }]}>
            Plan needs vs wants before you spend
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} color={accentColor} />
      </Pressable>

      <FinanceTrainerQuickActions
        accentColor={accentColor}
        palette={palette}
        isDark={isDark}
        onAddExpense={() => router.push('/finance/add-expense' as never)}
        onAddIncome={() => router.push('/finance/add-income' as never)}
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

      <FinanceInsightsCard
        lines={insights.lines}
        accentColor={accentColor}
        animateKey={insightKey}
        palette={palette}
        isDark={isDark}
      />

      <FinanceWhyMattersRow
        accentColor={accentColor}
        label={insights.whyMattersLabel}
        value={insights.whyMattersValue}
        subLabel={disc > 0 ? 'Wants & impulses (month)' : undefined}
        subValue={disc > 0 ? money(disc) : undefined}
        palette={palette}
        isDark={isDark}
      />

      <Text style={[styles.sectionLabel, { color: accentColor }]}>RECENT</Text>
      <ModeAccentListShell palette={palette} accentColor={accentColor} isDark={isDark}>
        {recent.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textSecondary }]}>
            No expenses yet. Log one while it still hurts.
          </Text>
        ) : (
          recent.map((e) => (
            <FinanceTransactionRow
              key={e.id}
              amount={e.amount}
              categoryLabel={categoryName(e.categoryId)}
              title={e.description ?? categoryName(e.categoryId)}
              dateStr={e.date}
              tag={e.tag}
              palette={palette}
              onPress={() =>
                router.push(`/finance/add-expense?id=${encodeURIComponent(e.id)}` as never)
              }
              onSwipeDelete={async () => {
                await deleteExpense(e.id);
                await refresh();
              }}
            />
          ))
        )}
        <Pressable style={styles.seeAll} onPress={() => router.push('/finance/transactions' as never)}>
          <Text style={[styles.seeAllText, { color: accentColor }]}>Full history</Text>
          <MaterialIcons name="chevron-right" size={20} color={accentColor} />
        </Pressable>
      </ModeAccentListShell>

      {showBankCard ? (
        <View style={styles.bankBottom}>
          <BankOptionalCard accentColor={accentColor} palette={palette} isDark={isDark} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  loading: {
    marginTop: spacing.section,
    padding: spacing.xl,
    alignItems: 'center',
  },
  incomeNote: { ...typography.caption },
  incomeStrong: { ...typography.captionStrong },
  shoppingEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  shoppingIconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shoppingEntryText: { flex: 1, minWidth: 0 },
  shoppingEntryTitle: { ...typography.bodyStrong },
  shoppingEntrySub: { ...typography.caption, marginTop: 2 },
  sectionLabel: { ...typography.label },
  empty: {
    ...typography.body,
    paddingVertical: spacing.xl,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    minHeight: 48,
    gap: 4,
  },
  seeAllText: { ...typography.bodyStrong },
  bankBottom: { marginTop: spacing.sm },
});
