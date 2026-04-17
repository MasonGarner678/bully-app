import type { ExpenseEntry, FinanceState, SubscriptionEntry } from '@/features/finance/types/finance';
import { categoryName } from '@/features/finance/services/financeStorage';

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function currentMonthPrefix(d = new Date()): string {
  return d.toISOString().slice(0, 7);
}

/** Sunday-start week, local calendar. */
export function weekRangeLocal(d = new Date()): { start: string; end: string } {
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - end.getDay());
  const fmt = (x: Date) => {
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, '0');
    const day = String(x.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  return { start: fmt(start), end: fmt(end) };
}

export function expensesInRange(expenses: ExpenseEntry[], start: string, end: string): ExpenseEntry[] {
  return expenses.filter((e) => e.date >= start && e.date <= end);
}

export function sumAmounts(entries: { amount: number }[]): number {
  return entries.reduce((s, e) => s + e.amount, 0);
}

export function spentThisMonth(expenses: ExpenseEntry[]): number {
  const prefix = currentMonthPrefix();
  return sumAmounts(expenses.filter((e) => e.date.startsWith(prefix)));
}

export function spentToday(expenses: ExpenseEntry[]): number {
  const t = todayStr();
  return sumAmounts(expenses.filter((e) => e.date === t));
}

export function spentThisWeek(expenses: ExpenseEntry[]): number {
  const { start, end } = weekRangeLocal();
  return sumAmounts(expensesInRange(expenses, start, end));
}

export function topCategoryInMonth(
  state: FinanceState,
  monthPrefix = currentMonthPrefix()
): { categoryId: string; label: string; total: number } | null {
  const list = state.expenses.filter((e) => e.date.startsWith(monthPrefix));
  if (list.length === 0) return null;
  const map = new Map<string, number>();
  for (const e of list) {
    map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount);
  }
  let bestId = '';
  let best = 0;
  for (const [id, total] of map) {
    if (total > best) {
      best = total;
      bestId = id;
    }
  }
  return { categoryId: bestId, label: categoryName(state, bestId), total: best };
}

export function topCategoryThisWeek(
  state: FinanceState
): { categoryId: string; label: string; total: number } | null {
  const { start, end } = weekRangeLocal();
  const list = expensesInRange(state.expenses, start, end);
  if (list.length === 0) return null;
  const map = new Map<string, number>();
  for (const e of list) {
    map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount);
  }
  let bestId = '';
  let best = 0;
  for (const [id, total] of map) {
    if (total > best) {
      best = total;
      bestId = id;
    }
  }
  return { categoryId: bestId, label: categoryName(state, bestId), total: best };
}

export type PaceLabel = 'under control' | 'watch it' | 'getting reckless';

export function weeklyPaceLabel(state: FinanceState): PaceLabel {
  const monthly = state.budget.monthlyTotal;
  if (monthly <= 0) return 'under control';
  const weeklyTarget = monthly / 4;
  const spent = spentThisWeek(state.expenses);
  const ratio = weeklyTarget > 0 ? spent / weeklyTarget : 0;
  if (ratio < 0.75) return 'under control';
  if (ratio < 1.05) return 'watch it';
  return 'getting reckless';
}

export function budgetPercentUsed(state: FinanceState): number {
  const cap = state.budget.monthlyTotal;
  if (cap <= 0) return 0;
  const spent = spentThisMonth(state.expenses);
  return Math.min(100, Math.round((spent / cap) * 100));
}

export function uncategorizedExpenseCount(expenses: ExpenseEntry[]): number {
  return expenses.filter((e) => e.categoryId === 'uncategorized').length;
}

export function subscriptionsDueWithinDays(
  subscriptions: SubscriptionEntry[],
  todayStr: string,
  withinDays: number
): SubscriptionEntry[] {
  const t0 = new Date(`${todayStr}T12:00:00`).getTime();
  return subscriptions.filter((s) => {
    const d = new Date(`${s.nextChargeDate}T12:00:00`).getTime();
    const days = Math.round((d - t0) / 86400000);
    return days >= 0 && days <= withinDays;
  });
}

/** Rough daily allowance from monthly cap (30-day spread). */
export function dailyBudgetAllowance(monthlyTotal: number): number {
  if (monthlyTotal <= 0) return 0;
  return monthlyTotal / 30;
}
