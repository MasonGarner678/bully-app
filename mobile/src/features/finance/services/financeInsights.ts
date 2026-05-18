/** TODO: Rich finance insights when analytics phase ships. */

import type { ExpenseEntry, FinanceState } from '@/features/finance/types/finance';

export function daysSinceLastFinanceTouch(lastActivityDate: string | null): number {
  if (!lastActivityDate) return 999;
  const today = new Date().toISOString().slice(0, 10);
  const t0 = new Date(`${today}T12:00:00`).getTime();
  const t1 = new Date(`${lastActivityDate}T12:00:00`).getTime();
  return Math.max(0, Math.round((t0 - t1) / 86400000));
}

export function previousWeekRangeLocal(d = new Date()): { start: string; end: string } {
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  end.setDate(end.getDate() - end.getDay() - 1);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const fmt = (x: Date) => x.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

export function spentInWeekRange(expenses: ExpenseEntry[], start: string, end: string): number {
  return expenses
    .filter((e) => e.date >= start && e.date <= end)
    .reduce((s, e) => s + e.amount, 0);
}

export function foodSpendThisMonth(state: FinanceState): number {
  const prefix = new Date().toISOString().slice(0, 7);
  return state.expenses
    .filter((e) => e.date.startsWith(prefix) && e.categoryId === 'food')
    .reduce((s, e) => s + e.amount, 0);
}
