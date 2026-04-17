import type { FinanceState } from '@/features/finance/types/finance';
import {
  currentMonthPrefix,
  dailyBudgetAllowance,
  spentToday,
  spentThisMonth,
  uncategorizedExpenseCount,
  subscriptionsDueWithinDays,
  weekRangeLocal,
  sumAmounts,
  expensesInRange,
} from '@/features/finance/services/financeMetrics';
import { shoppingListTotals } from '@/features/finance/services/shoppingListCoaching';
import type { ShoppingListItem } from '@/features/finance/types/shoppingList';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';

export type MoneyMissionKind =
  | 'categorize'
  | 'pace'
  | 'review_spend'
  | 'subscriptions'
  | 'shopping'
  | 'check_in'
  | 'log_gap';

export type MoneyMission = {
  kind: MoneyMissionKind;
  title: string;
  subtitle: string;
  whyToday: string;
  ctaLabel: string;
  /** Route path or special key */
  ctaTarget: 'add-expense' | 'transactions' | 'shopping-list' | 'check-in' | 'budget';
  quickStat?: string;
  streakPreserving: boolean;
};

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function buildMoneyMission(
  state: FinanceState,
  opts: {
    todayStr?: string;
    shoppingItems: ShoppingListItem[];
    /** Global daily check-in completed today */
    checkedInToday?: boolean;
    /** Expense count logged today */
    todayExpenseCount?: number;
  }
): MoneyMission {
  const todayStr = opts.todayStr ?? getTodayDateStr();
  const uncategorized = uncategorizedExpenseCount(state.expenses);
  const monthPrefix = currentMonthPrefix();
  const monthTx = state.expenses.filter((e) => e.date.startsWith(monthPrefix)).length;
  const todaySpent = spentToday(state.expenses);
  const cap = state.budget.monthlyTotal;
  const dailyAllow = dailyBudgetAllowance(cap);
  const paceOk = todaySpent <= dailyAllow * 1.1 || cap <= 0;
  const subsSoon = subscriptionsDueWithinDays(state.subscriptions, todayStr, 7);
  const shopTotals = shoppingListTotals(opts.shoppingItems);
  const openShop = opts.shoppingItems.filter((i) => !i.purchased);

  if (uncategorized >= 3) {
    return {
      kind: 'categorize',
      title: `Categorize ${uncategorized} purchases`,
      subtitle: 'Your budget math is lying until tags are real.',
      whyToday: 'Uncategorized transactions are blind spots — fix them before you spend again.',
      ctaLabel: 'Fix categories',
      ctaTarget: 'transactions',
      quickStat: `${uncategorized} uncategorized`,
      streakPreserving: true,
    };
  }

  if (subsSoon.length >= 2) {
    return {
      kind: 'subscriptions',
      title: 'Subscriptions charging soon',
      subtitle: 'Know what hits before it hits you.',
      whyToday: `${subsSoon.length} renewals in the next week — review or cancel dead weight.`,
      ctaLabel: 'Review subs',
      ctaTarget: 'budget',
      quickStat: `${subsSoon.length} due soon`,
      streakPreserving: true,
    };
  }

  if (!paceOk && cap > 0) {
    return {
      kind: 'pace',
      title: 'Slow today’s burn',
      subtitle: `You’re past today’s pace for a ${money(cap)} month.`,
      whyToday: `Today’s spend is ${money(todaySpent)} — daily allowance ~${money(dailyAllow)}.`,
      ctaLabel: 'Review today',
      ctaTarget: 'transactions',
      quickStat: `${money(todaySpent)} today`,
      streakPreserving: false,
    };
  }

  if (openShop.length >= 4 && shopTotals.unpurchasedTotal > 0) {
    return {
      kind: 'shopping',
      title: 'Finish the grocery mission',
      subtitle: `~${money(shopTotals.unpurchasedTotal)} still on your list.`,
      whyToday: 'Shop with a number, not vibes — hit your list before checkout adds chaos.',
      ctaLabel: 'Open list',
      ctaTarget: 'shopping-list',
      quickStat: `${openShop.length} items open`,
      streakPreserving: true,
    };
  }

  if (!opts.checkedInToday && monthTx > 0) {
    return {
      kind: 'check_in',
      title: 'Daily money check-in',
      subtitle: 'Face the numbers. No pretending.',
      whyToday: 'One tap of honesty keeps the streak from being theater.',
      ctaLabel: 'Check in',
      ctaTarget: 'check-in',
      streakPreserving: true,
    };
  }

  if ((opts.todayExpenseCount ?? 0) === 0 && monthTx > 0) {
    return {
      kind: 'log_gap',
      title: 'Log something today',
      subtitle: 'Silence is not a flex.',
      whyToday: 'If you spent, you log. If you didn’t spend, prove it.',
      ctaLabel: 'Add expense',
      ctaTarget: 'add-expense',
      streakPreserving: true,
    };
  }

  const { start, end } = weekRangeLocal();
  const weekSpend = sumAmounts(expensesInRange(state.expenses, start, end));

  return {
    kind: 'review_spend',
    title: 'Review this week’s spending',
    subtitle: `${money(weekSpend)} out the door so far.`,
    whyToday: `Top discipline: know where ${money(weekSpend)} went before you spend more.`,
    ctaLabel: 'See transactions',
    ctaTarget: 'transactions',
    quickStat: `${money(weekSpend)} this week`,
    streakPreserving: true,
  };
}
