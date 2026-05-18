/**
 * Finance home body — control center: mission → status → act → drill down → accountability.
 *
 * TODO: PLUS FEATURE - AI financial assistant ("Can I afford this?")
 * TODO: PLUS FEATURE - predictive cash flow
 * TODO: PLUS FEATURE - auto categorization (AI)
 * TODO: PLUS FEATURE - smart recommendations
 * TODO: PLUS FEATURE - bank syncing (@/shared/services/bank — TODO: integrate Plaid)
 * TODO: PLUS FEATURE - automated savings rules
 * TODO: PLUS FEATURE - subscription cancellation tools
 * TODO: PLUS FEATURE - advanced finance analytics
 * TODO: PLUS FEATURE - AI money coach recommendations
 */

import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { useShoppingList } from '@/features/finance/hooks/useShoppingList';
import { BudgetCard } from '@/features/finance/components/BudgetCard';
import { FinanceTrainerQuickActions } from '@/features/finance/components/FinanceTrainerQuickActions';
import { FinanceSpendingBreakdown } from '@/features/finance/components/FinanceSpendingBreakdown';
import { FinanceSubscriptionsSection } from '@/features/finance/components/FinanceSubscriptionsSection';
import { BankOptionalCard } from '@/features/finance/components/BankOptionalCard';
import { FinanceMoneyMissionCard } from '@/features/finance/components/FinanceMoneyMissionCard';
import { FinanceStatusStrip } from '@/features/finance/components/FinanceStatusStrip';
import { FinanceTodayWeekSummary } from '@/features/finance/components/FinanceTodayWeekSummary';
import { FinanceStreakWidget } from '@/features/finance/components/FinanceStreakWidget';
import { HomeSectionGroup } from '@/features/dashboard/components/HomeSectionGroup';
import { theme } from '@/shared/theme/theme';
import { darkPalette } from '@/shared/theme/appearancePalette';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { currentMonthPrefix } from '@/features/finance/services/financeMetrics';
import { buildMoneyMission, type MoneyMission } from '@/features/finance/services/financeMoneyMission';
import { buildFinanceHeroRealityPool } from '@/features/finance/services/financeHeroReality';
import { budgetPaceFromPercent } from '@/features/finance/services/financePace';
import { shoppingListTotals } from '@/features/finance/services/shoppingListCoaching';
import { hasGlobalCheckInForDate } from '@/features/streaks/services/discipline';
import type { ExpenseEntry } from '@/features/finance/types/finance';
import { useBankIntegration } from '@/features/finance/hooks/useBankIntegration';
import { usePlusAccess } from '@/features/plus/hooks/usePlusAccess';
import { financeDailyInsight } from '@/services/api/aiService';
import {
  AppCard,
  HeroStat,
  ProgressBar,
  RealityCheckCard,
  StreakRing,
  WeekDots,
  type RealityCheckSeverity,
} from '@/components/primitives';
import { useTheme } from '@/theme';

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
  const { items: shoppingItems } = useShoppingList();
  const bank = useBankIntegration();
  const devPublicToken = process.env.EXPO_PUBLIC_PLAID_DEV_PUBLIC_TOKEN;

  const todayStr = getTodayDateStr();
  const [checkedInToday, setCheckedInToday] = useState(false);
  const { isPlus } = usePlusAccess();
  const [aiMoneyLine, setAiMoneyLine] = useState<string | null>(null);
  const themeV2 = useTheme();

  useEffect(() => {
    if (!isPlus || !derived || !state) return;
    let cancelled = false;
    void financeDailyInsight({
      spentToday: derived.spentDay,
      uncategorized: derived.uncategorizedCount,
      streakDays: state.streak.current,
    }).then((r) => {
      if (!cancelled) setAiMoneyLine(r.message);
    });
    return () => {
      cancelled = true;
    };
  }, [isPlus, derived, state]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      hasGlobalCheckInForDate(todayStr).then((v) => {
        if (!cancelled) setCheckedInToday(v);
      });
      return () => {
        cancelled = true;
      };
    }, [todayStr])
  );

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

  const todayExpenseCount = useMemo(() => {
    if (!state) return 0;
    return state.expenses.filter((e) => e.date === todayStr).length;
  }, [state, todayStr]);

  const mission = useMemo(() => {
    if (!state) return null;
    return buildMoneyMission(state, {
      todayStr,
      shoppingItems,
      checkedInToday,
      todayExpenseCount,
    });
  }, [state, todayStr, shoppingItems, checkedInToday, todayExpenseCount]);

  const realityMessages = useMemo(() => {
    if (!state || !derived) return ['No data. No discipline.'];
    return buildFinanceHeroRealityPool(state, derived.spentMonth, todayStr);
  }, [state, derived, todayStr]);

  const shoppingOpenEstimate = useMemo(() => shoppingListTotals(shoppingItems).unpurchasedTotal, [shoppingItems]);

  const onMissionCta = useCallback(
    (m: MoneyMission) => {
      const paths: Record<MoneyMission['ctaTarget'], string> = {
        'add-expense': '/finance/add-expense',
        transactions: '/finance/transactions',
        'shopping-list': '/finance/shopping-list',
        'check-in': '/finance/check-in',
        budget: '/finance/budget',
      };
      router.push(paths[m.ctaTarget] as never);
    },
    [router]
  );

  const onRepeatExpense = useCallback(
    async (template: ExpenseEntry) => {
      const today = getTodayDateStr();
      await addExpense({
        amount: template.amount,
        categoryId: template.categoryId,
        description: template.description,
        date: today,
        tag: template.tag ?? null,
        merchant: template.merchant,
        sourceType: template.sourceType ?? 'manual',
      });
      await refresh();
    },
    [addExpense, refresh]
  );

  if (loading || !state || !derived || !mission) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={accentColor} />
      </View>
    );
  }

  /* --- Finance v2 hero metrics --- */
  const pace = budgetPaceFromPercent(derived.percentUsed);
  const heroSeverity: RealityCheckSeverity =
    pace.key === 'overspending'
      ? 'savage'
      : pace.key === 'watch'
        ? 'warning'
        : state.streak.current === 0
          ? 'warning'
          : 'chill';
  const paceColor =
    pace.key === 'overspending'
      ? themeV2.colors.error
      : pace.key === 'watch'
        ? themeV2.colors.warning
        : themeV2.colors.success;

  const last7DotsCompleted = ((): boolean[] => {
    const arr: boolean[] = [];
    const d = new Date(`${todayStr}T12:00:00`);
    d.setDate(d.getDate() - 6);
    const expenseDays = new Set(state.expenses.map((e) => e.date));
    const incomeDays = new Set(state.income.map((e) => e.date));
    for (let i = 0; i < 7; i++) {
      const key = d.toISOString().slice(0, 10);
      arr.push(expenseDays.has(key) || incomeDays.has(key));
      d.setDate(d.getDate() + 1);
    }
    return arr;
  })();

  const formatMoney = (n: number) =>
    n.toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });

  return (
    <View style={styles.container}>
      {/* --- Finance v2 hero: reality + premium command center --- */}
      <View style={financeHeroStyles.heroStack}>
        <RealityCheckCard
          title={realityMessages[0] ?? 'Lock in before your account starts crying.'}
          message={realityMessages[1]}
          severity={heroSeverity}
          mode="finance"
          eyebrow="MONEY REALITY"
          ctaLabel="Check in"
          onPressCta={() => router.push('/finance/check-in' as never)}
        />

        <AppCard
          variant="elevated"
          title="Command center"
          subtitle={`${pace.label} · ${derived.percentUsed}% of cap`}
        >
          <View style={financeHeroStyles.statsRow}>
            <View style={financeHeroStyles.statsCol}>
              <HeroStat
                value={formatMoney(derived.remaining)}
                label="Left this month"
                sublabel={
                  derived.percentUsed >= 100
                    ? 'Over budget — fix it now.'
                    : `${formatMoney(derived.spentMonth)} spent`
                }
                trend={
                  derived.percentUsed >= 100
                    ? 'down'
                    : derived.percentUsed >= 75
                      ? 'flat'
                      : 'up'
                }
                trendValue={pace.label}
                compact
              />
              <HeroStat
                value={formatMoney(derived.spentDay)}
                label="Today"
                sublabel={
                  derived.spentDay === 0
                    ? 'Zero swipes. Discipline wins quietly.'
                    : `${derived.txCountWeek} tx this week`
                }
                compact
              />
            </View>
            <StreakRing
              value={state.streak.current}
              max={7}
              size={96}
              thickness={7}
              sublabel="day streak"
            />
          </View>

          <ProgressBar
            value={Math.min(derived.percentUsed, 100)}
            max={100}
            color={paceColor}
            label={`${derived.percentUsed}% of monthly cap`}
            showPercent
            height={10}
            style={financeHeroStyles.heroProgress}
          />

          <WeekDots
            completed={last7DotsCompleted}
            todayIndex={6}
            accentColor={accentColor}
            style={financeHeroStyles.heroWeek}
          />
        </AppCard>
      </View>

      <HomeSectionGroup
        title="Today"
        subtitle="One job. Then the rest."
        accentColor={accentColor}
        palette={palette}
      >
        <FinanceMoneyMissionCard
          palette={palette}
          accentColor={accentColor}
          isDark={isDark}
          mission={mission}
          onPressCta={onMissionCta}
        />
      </HomeSectionGroup>

      <HomeSectionGroup title="Pulse" subtitle="Fast read — no spreadsheet cosplay." accentColor={accentColor} palette={palette}>
        <FinanceStatusStrip
          palette={palette}
          accentColor={accentColor}
          isDark={isDark}
          remainingMonth={derived.remaining}
          spentToday={derived.spentDay}
          uncategorizedCount={derived.uncategorizedCount}
          subsDueSoon={derived.subscriptionsDueSoon}
          shoppingOpenEstimate={shoppingOpenEstimate}
        />
        <View style={styles.streakRow}>
          <FinanceStreakWidget
            current={state.streak.current}
            best={state.streak.longest}
            lastCheckInDate={state.streak.lastActivityDate}
            accentColor={accentColor}
            compact
          />
        </View>
        <FinanceTodayWeekSummary
          spentToday={derived.spentDay}
          spentWeek={derived.spentWeek}
          topCategoryLabel={derived.topWeek?.label ?? null}
          paceLabel={derived.paceLabel}
          accentColor={accentColor}
        />
        {isPlus && aiMoneyLine ? (
          <View style={[styles.aiHint, { borderColor: palette.border, backgroundColor: palette.surface }]}>
            <Text style={[styles.aiHintLabel, { color: accentColor }]}>PLUS · AI</Text>
            <Text style={[styles.aiHintBody, { color: palette.textSecondary }]}>{aiMoneyLine}</Text>
          </View>
        ) : null}
      </HomeSectionGroup>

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

      {realityMessages.length > 1 ? (
        <HomeSectionGroup title="Reality check" accentColor={accentColor} palette={palette}>
          <RealityCheckCard
            title={
              realityMessages[1] ??
              'Your wallet fighting for its life.'
            }
            message={realityMessages[2]}
            severity={heroSeverity === 'savage' ? 'savage' : 'warning'}
            mode="finance"
            eyebrow="MORE REALITY"
          />
        </HomeSectionGroup>
      ) : null}

      {showBankCard ? (
        <View style={styles.bankBottom}>
          <BankOptionalCard
            accentColor={accentColor}
            palette={palette}
            isDark={isDark}
            state={bank.state}
            onConnect={async () => {
              await bank.createLinkToken();
              if (devPublicToken) {
                await bank.connectWithPublicToken(devPublicToken);
                await bank.syncNow();
                return;
              }
              Alert.alert(
                'Plaid Link UI pending',
                'Link token generated, but native Plaid Link is not wired in this build yet. Set EXPO_PUBLIC_PLAID_DEV_PUBLIC_TOKEN for dev connect testing.'
              );
            }}
            onSync={bank.syncNow}
            onDisconnect={bank.disconnect}
          />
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
  streakRow: {
    marginBottom: spacing.sm,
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
  aiHint: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  aiHintLabel: { ...typography.label, fontSize: 10 },
  aiHintBody: { ...typography.caption, lineHeight: 18 },
});

const financeHeroStyles = StyleSheet.create({
  heroStack: {
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  statsCol: {
    flex: 1,
    gap: 12,
  },
  heroProgress: {
    marginTop: 16,
  },
  heroWeek: {
    marginTop: 16,
  },
});
