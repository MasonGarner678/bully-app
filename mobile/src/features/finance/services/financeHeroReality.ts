/** TODO: AI-assisted hero reality pool when Plus money coach ships. */

import type { FinanceState } from '@/features/finance/types/finance';
import type { RealityCheckUserState } from '@/shared/services/realityCheckEngine';
import { daysSinceLastFinanceTouch, foodSpendThisMonth } from '@/features/finance/services/financeInsights';
import { budgetPercentUsed } from '@/features/finance/services/financeMetrics';

export function buildFinanceHeroRealityPool(
  state: FinanceState,
  spentMonth: number,
  todayStr: string
): string[] {
  const pct = budgetPercentUsed(state);
  const gap = daysSinceLastFinanceTouch(state.streak.lastActivityDate);
  const todayLogs = state.expenses.filter((e) => e.date === todayStr).length;
  const msgs: string[] = [];
  if (gap >= 3) msgs.push('You ghosted your ledger. Open it before you spend blind.');
  if (pct >= 88) msgs.push("You're in the red zone. Slow the bleed.");
  if (todayLogs === 0 && state.expenses.length > 0) msgs.push("Nothing logged today — that doesn't mean you didn't spend.");
  if (msgs.length === 0) msgs.push('Stay honest with the numbers.');
  if (spentMonth > 0 && state.budget.monthlyTotal > 0) {
    msgs.push(
      `${spentMonth.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} out the door this month.`
    );
  }
  return msgs;
}

export function buildMoneyRealityUserState(
  state: FinanceState,
  spentMonth: number,
  todayStr: string
): RealityCheckUserState {
  return {
    todayStr,
    streakDays: state.streak.current,
    financeState: state,
    spentMonth,
    financeExpenseCountToday: state.expenses.filter((e) => e.date === todayStr).length,
    financeFoodSpendMonth: foodSpendThisMonth(state),
  };
}
