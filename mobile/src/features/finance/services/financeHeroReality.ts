/**
 * Finance hero: build userState for the shared Reality Check engine + rotating message pool.
 */

import { getRealityCheckMessage, type RealityCheckUserState } from '@/shared/services/realityCheckEngine';
import { currentMonthPrefix } from '@/features/finance/services/financeMetrics';
import type { FinanceState } from '@/features/finance/types/finance';

function fmtUsd(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function buildMoneyRealityUserState(
  state: FinanceState,
  spentMonth: number,
  todayStr: string
): RealityCheckUserState {
  const prefix = currentMonthPrefix();
  const foodSpend = state.expenses
    .filter((e) => e.date.startsWith(prefix) && e.categoryId === 'food')
    .reduce((s, e) => s + e.amount, 0);
  const todayCount = state.expenses.filter((e) => e.date === todayStr).length;
  return {
    todayStr,
    streakDays: state.streak.current,
    financeState: state,
    spentMonth,
    financeExpenseCountToday: todayCount,
    financeFoodSpendMonth: foodSpend >= 25 ? foodSpend : undefined,
  };
}

/** 2–5 distinct lines for hero rotation (finance mode only). */
export function buildFinanceHeroRealityPool(
  state: FinanceState | null,
  spentMonth: number,
  todayStr: string
): string[] {
  if (!state) return ['No data. No discipline.'];
  const u = buildMoneyRealityUserState(state, spentMonth, todayStr);
  const primary = getRealityCheckMessage('money', u).message;
  const pool: string[] = [primary];

  const cap = state.budget.monthlyTotal;
  const pct = cap > 0 ? Math.round((spentMonth / cap) * 100) : 0;
  const rem = Math.max(0, cap - spentMonth);

  const extras: string[] = [];
  if (cap > 0 && pct >= 40 && pct < 100) {
    extras.push(`${pct}% of the budget gone. Still pretending it's fine?`);
  }
  if (rem > 0 && cap > 0) {
    extras.push(`${fmtUsd(rem)} left this month — earn it with behavior, not hope.`);
  }
  if (state.streak.current >= 2) {
    extras.push(`${state.streak.current}-day logging streak. One lazy day resets the story.`);
  }
  const top = [...state.expenses]
    .filter((e) => e.date.startsWith(currentMonthPrefix()))
    .sort((a, b) => b.amount - a.amount)[0];
  if (top && top.amount >= 25) {
    const label = top.description?.trim() || 'a purchase';
    extras.push(`Biggest hit this month: ${fmtUsd(top.amount)} on ${label}.`);
  }

  for (const x of extras) {
    if (x && x !== primary && !pool.includes(x)) pool.push(x);
  }
  return pool.slice(0, 5);
}
