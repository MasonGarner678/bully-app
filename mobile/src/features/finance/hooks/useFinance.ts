/**
 * Finance Mode state: local persistence + streak on meaningful actions.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import {
  getFinanceState,
  setFinanceState,
  applyStreakForActivity,
  allCategories,
  categoryName,
} from '@/features/finance/services/financeStorage';
import {
  spentThisMonth,
  spentThisWeek,
  spentToday,
  topCategoryThisWeek,
  topCategoryInMonth,
  weeklyPaceLabel,
  budgetPercentUsed,
  sumAmounts,
  expensesInRange,
  weekRangeLocal,
  currentMonthPrefix,
  uncategorizedExpenseCount,
  subscriptionsDueWithinDays,
} from '@/features/finance/services/financeMetrics';
import type {
  ExpenseEntry,
  ExpenseSourceType,
  FinanceState,
  IncomeEntry,
  ExpenseTag,
  SubscriptionEntry,
} from '@/features/finance/types/finance';
import { newId } from '@/features/finance/types/finance';

export function useFinance() {
  const [state, setState] = useState<FinanceState | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const s = await getFinanceState();
    setState(s);
    return s;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      getFinanceState().then((s) => {
        if (!cancelled) {
          setState(s);
          setLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const persist = useCallback(async (next: FinanceState) => {
    await setFinanceState(next);
    setState(next);
  }, []);

  /** Credit today for finance streak (idempotent per calendar day). */
  const recordFinanceActivity = useCallback(async () => {
    const s = await getFinanceState();
    const today = getTodayDateStr();
    const streak = applyStreakForActivity(s.streak, today);
    if (streak === s.streak) return s;
    const next = { ...s, streak };
    await persist(next);
    return next;
  }, [persist]);

  const addExpense = useCallback(
    async (input: {
      amount: number;
      categoryId: string;
      description?: string;
      date: string;
      tag?: ExpenseTag | null;
      merchant?: string;
      sourceType?: ExpenseSourceType;
    }) => {
      const s = await getFinanceState();
      const entry: ExpenseEntry = {
        ...input,
        sourceType: input.sourceType ?? 'manual',
        id: newId(),
        createdAt: new Date().toISOString(),
      };
      const today = getTodayDateStr();
      const streak = applyStreakForActivity(s.streak, today);
      await persist({
        ...s,
        expenses: [entry, ...s.expenses],
        streak,
      });
    },
    [persist]
  );

  const updateExpense = useCallback(
    async (
      id: string,
      patch: Partial<Pick<ExpenseEntry, 'amount' | 'categoryId' | 'description' | 'date' | 'tag' | 'merchant' | 'sourceType'>>
    ) => {
      const s = await getFinanceState();
      const expenses = s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e));
      await persist({ ...s, expenses });
    },
    [persist]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      const s = await getFinanceState();
      await persist({ ...s, expenses: s.expenses.filter((e) => e.id !== id) });
    },
    [persist]
  );

  const addSubscription = useCallback(
    async (input: { name: string; monthlyAmount: number; nextChargeDate: string }) => {
      const s = await getFinanceState();
      const entry: SubscriptionEntry = {
        ...input,
        name: input.name.trim(),
        id: newId(),
        createdAt: new Date().toISOString(),
      };
      await persist({ ...s, subscriptions: [...s.subscriptions, entry] });
    },
    [persist]
  );

  const updateSubscription = useCallback(
    async (
      id: string,
      patch: Partial<Pick<SubscriptionEntry, 'name' | 'monthlyAmount' | 'nextChargeDate'>>
    ) => {
      const s = await getFinanceState();
      const subscriptions = s.subscriptions.map((x) => (x.id === id ? { ...x, ...patch } : x));
      await persist({ ...s, subscriptions });
    },
    [persist]
  );

  const deleteSubscription = useCallback(
    async (id: string) => {
      const s = await getFinanceState();
      await persist({ ...s, subscriptions: s.subscriptions.filter((x) => x.id !== id) });
    },
    [persist]
  );

  const addIncome = useCallback(
    async (input: { amount: number; source: string; date: string; note?: string }) => {
      const s = await getFinanceState();
      const entry: IncomeEntry = {
        ...input,
        id: newId(),
        createdAt: new Date().toISOString(),
      };
      const today = getTodayDateStr();
      const streak = applyStreakForActivity(s.streak, today);
      await persist({
        ...s,
        income: [entry, ...s.income],
        streak,
      });
    },
    [persist]
  );

  const setMonthlyBudget = useCallback(
    async (monthlyTotal: number, categoryCaps?: Record<string, number>) => {
      const s = await getFinanceState();
      await persist({
        ...s,
        budget: {
          monthlyTotal: Math.max(0, monthlyTotal),
          categoryCaps: categoryCaps ?? s.budget.categoryCaps,
        },
      });
    },
    [persist]
  );

  const setCategoryCaps = useCallback(
    async (categoryCaps: Record<string, number>) => {
      const s = await getFinanceState();
      await persist({
        ...s,
        budget: { ...s.budget, categoryCaps: { ...categoryCaps } },
      });
    },
    [persist]
  );

  const addCustomCategory = useCallback(
    async (name: string) => {
      const s = await getFinanceState();
      const id = `custom_${newId()}`;
      const trimmed = name.trim();
      if (!trimmed) return;
      await persist({
        ...s,
        customCategories: [...s.customCategories, { id, name: trimmed, isCustom: true }],
      });
      return id;
    },
    [persist]
  );

  const categories = state ? allCategories(state) : [];

  const derived = state
    ? {
        spentMonth: spentThisMonth(state.expenses),
        spentWeek: spentThisWeek(state.expenses),
        spentDay: spentToday(state.expenses),
        topWeek: topCategoryThisWeek(state),
        paceLabel: weeklyPaceLabel(state),
        percentUsed: budgetPercentUsed(state),
        remaining: Math.max(0, state.budget.monthlyTotal - spentThisMonth(state.expenses)),
        incomeThisMonth: sumAmounts(
          state.income.filter((i) => i.date.startsWith(currentMonthPrefix()))
        ),
        txCountWeek: expensesInRange(state.expenses, weekRangeLocal().start, weekRangeLocal().end).length,
        txCountMonth: state.expenses.filter((e) => e.date.startsWith(currentMonthPrefix())).length,
        topMonth: topCategoryInMonth(state),
        uncategorizedCount: uncategorizedExpenseCount(state.expenses),
        subscriptionsDueSoon: subscriptionsDueWithinDays(state.subscriptions, getTodayDateStr(), 7).length,
      }
    : null;

  return {
    state,
    loading,
    refresh,
    persist,
    recordFinanceActivity,
    addExpense,
    updateExpense,
    deleteExpense,
    addIncome,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    setMonthlyBudget,
    setCategoryCaps,
    addCustomCategory,
    categories,
    categoryName: (id: string) => (state ? categoryName(state, id) : id),
    derived,
  };
}
