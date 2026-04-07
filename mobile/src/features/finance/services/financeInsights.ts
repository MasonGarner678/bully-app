/**
 * Coaching-style copy — tough, local, rule-based (no backend).
 */

import type { ExpenseEntry, FinanceState } from '@/features/finance/types/finance';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import {
  currentMonthPrefix,
  expensesInRange,
  sumAmounts,
  topCategoryInMonth,
  topCategoryThisWeek,
  weekRangeLocal,
} from '@/features/finance/services/financeMetrics';

function fmtRange(start: Date, end: Date): { start: string; end: string } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const f = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return { start: f(start), end: f(end) };
}

export function previousWeekRangeLocal(d = new Date()): { start: string; end: string } {
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const thisWeekStart = new Date(end);
  thisWeekStart.setDate(end.getDate() - end.getDay());
  const prevEnd = new Date(thisWeekStart);
  prevEnd.setDate(thisWeekStart.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevEnd.getDate() - 6);
  return fmtRange(prevStart, prevEnd);
}

export function spentInWeekRange(expenses: ExpenseEntry[], start: string, end: string): number {
  return sumAmounts(expensesInRange(expenses, start, end));
}

export function discretionarySpentThisMonth(expenses: ExpenseEntry[]): number {
  const prefix = currentMonthPrefix();
  return sumAmounts(
    expenses.filter(
      (e) =>
        e.date.startsWith(prefix) && (e.tag === 'want' || e.tag === 'impulse')
    )
  );
}

/** Days since last finance streak credit (check-in / log / dashboard). */
export function daysSinceLastFinanceTouch(last: string | null): number {
  if (!last) return 999;
  const today = getTodayDateStr();
  const d0 = new Date(today + 'T12:00:00').getTime();
  const d1 = new Date(last + 'T12:00:00').getTime();
  return Math.round((d0 - d1) / 86400000);
}

/** Headline reality line — reactive to ledger + budget. */
export function buildFinanceCoachReality(state: FinanceState, spentMonth: number): string {
  const cap = state.budget.monthlyTotal;
  const pct = cap > 0 ? Math.round((spentMonth / cap) * 100) : 0;
  const disc = discretionarySpentThisMonth(state.expenses);
  const { start: wStart, end: wEnd } = weekRangeLocal();
  const { start: pStart, end: pEnd } = previousWeekRangeLocal();
  const thisWeek = spentInWeekRange(state.expenses, wStart, wEnd);
  const lastWeek = spentInWeekRange(state.expenses, pStart, pEnd);
  const gap = daysSinceLastFinanceTouch(state.streak.lastActivityDate);

  if (gap >= 3) {
    return "You've been avoiding this screen. Your spending didn't take a break — you did.";
  }
  if (cap > 0 && pct >= 100) {
    return "Budget's dead. Keep spending and you're choosing chaos on purpose.";
  }
  if (cap > 0 && pct >= 88) {
    return "You're in the red zone. One more 'small' buy and you're lying to yourself.";
  }
  if (disc >= 100 && disc >= spentMonth * 0.22) {
    return 'Impulse spending is your problem.';
  }
  if (lastWeek > 0 && thisWeek > lastWeek * 1.12) {
    return "You're spending harder than last week. That's a choice — own it.";
  }
  if (cap > 0 && pct < 55 && spentMonth > 0) {
    return "You're under budget. Don't get comfortable.";
  }
  if (spentMonth === 0) {
    return 'Nothing logged. Either you spent nothing or you hid from the truth.';
  }
  return 'The numbers are in front of you. Execute like you mean it.';
}

export interface FinanceInsightPayload {
  lines: string[];
  whyMattersLabel: string;
  whyMattersValue: string;
}

export function buildFinanceInsights(state: FinanceState, spentMonth: number): FinanceInsightPayload {
  const lines: string[] = [];
  const { start: wStart, end: wEnd } = weekRangeLocal();
  const { start: pStart, end: pEnd } = previousWeekRangeLocal();
  const thisWeek = spentInWeekRange(state.expenses, wStart, wEnd);
  const lastWeek = spentInWeekRange(state.expenses, pStart, pEnd);
  const topWeek = topCategoryThisWeek(state);
  const topMonth = topCategoryInMonth(state);
  const cap = state.budget.monthlyTotal;
  const pct = cap > 0 ? Math.round((spentMonth / cap) * 100) : 0;
  const disc = discretionarySpentThisMonth(state.expenses);
  const gap = daysSinceLastFinanceTouch(state.streak.lastActivityDate);
  const txWeek = expensesInRange(state.expenses, wStart, wEnd).length;
  const needTaggedWeek = expensesInRange(state.expenses, wStart, wEnd).filter((e) => e.tag === 'need').length;

  if (gap >= 2) {
    lines.push(`Missed ${gap} day${gap === 1 ? '' : 's'} of showing up. Streaks break quietly — watch it.`);
  }

  if (state.streak.current >= 5) {
    lines.push(
      `Finance streak: ${state.streak.current} days. One lazy evening resets it — stay sharp.`
    );
  }

  if (txWeek >= 4) {
    lines.push(`You logged ${txWeek} transactions this week. That's discipline.`);
  } else if (spentMonth > 0 && txWeek === 0) {
    lines.push(`Nothing logged this week yet. If you spent, you're running blind.`);
  }

  if (needTaggedWeek >= 3 && disc < spentMonth * 0.15) {
    lines.push(`Needs are tagged. Good. Now cut the wants pretending to be needs.`);
  }

  if (lastWeek > 0) {
    if (thisWeek > lastWeek * 1.08) {
      lines.push(`This week is heavier than last. Slow down before the app has to roast you harder.`);
    } else if (thisWeek < lastWeek * 0.9 && lastWeek > 20) {
      lines.push(`Week's lighter than last. That's discipline — stack another one.`);
    }
  }

  if (topWeek && topMonth && topWeek.categoryId === topMonth.categoryId && spentMonth > 0) {
    lines.push(`${topWeek.label} keeps winning. If it's not intentional, fix the habit.`);
  } else if (topWeek) {
    lines.push(`${topWeek.label} is eating this week. Decide if that's acceptable.`);
  }

  if (cap > 0) {
    if (pct < 65) {
      lines.push(`~${pct}% of budget used. Room left — don't waste it on nonsense.`);
    } else if (pct < 100) {
      lines.push(`~${pct}% burned. Tighten wants before the month tightens you.`);
    } else {
      lines.push(`Budget blown. Damage control only — no hero purchases.`);
    }
  }

  if (disc > spentMonth * 0.25 && spentMonth > 40) {
    lines.push(`Wants and impulses are loud. Impulse spending is a you problem until you prove otherwise.`);
  } else if (disc > 0 && disc <= spentMonth * 0.12) {
    lines.push(`Discretionary is contained. Keep tagging — sloppy tags = sloppy discipline.`);
  }

  if (lines.length === 0) {
    lines.push('Log every spend. No log, no coaching — just vibes and regret.');
  }

  const streak = state.streak.current;
  const whyMattersLabel = 'Discipline streak';
  const whyMattersValue =
    streak > 0
      ? `${streak} days · best ${state.streak.longest}`
      : 'No streak yet — log or check in daily.';

  /** Rotate which bullets surface first (same rules, fresher order day to day). */
  const seed =
    new Date().getDate() + state.streak.current * 3 + Math.floor(spentMonth) + lines.length * 5;
  const s = lines.length > 0 ? seed % lines.length : 0;
  const rotated = lines.length > 0 ? [...lines.slice(s), ...lines.slice(0, s)] : lines;

  return {
    lines: rotated.slice(0, 4),
    whyMattersLabel,
    whyMattersValue,
  };
}
