/**
 * Central Reality Check copy for the home hero — deterministic from user state (no random slogans).
 */

import type { ModeId } from '@/shared/data/modes';
import type { SessionLogEntry } from '@/features/gym/services/gymOsStorage';
import { buildGymRealityInputFromLogs } from '@/features/gym/services/gymRealityCheck';
import type { FinanceState } from '@/features/finance/types/finance';
import {
  daysSinceLastFinanceTouch,
  previousWeekRangeLocal,
  spentInWeekRange,
} from '@/features/finance/services/financeInsights';
import { currentMonthPrefix, weekRangeLocal } from '@/features/finance/services/financeMetrics';

export type RealityCheckCategory =
  | 'missed_lazy'
  | 'progress'
  | 'regression'
  | 'consistency'
  | 'warning'
  | 'neutral';

export type RealityCheckUserState = {
  todayStr: string;
  streakDays: number;
  /** Gym */
  gymSessionLogs?: SessionLogEntry[];
  /** Money */
  financeState?: FinanceState | null;
  spentMonth?: number;
  /** Count of expenses logged for `todayStr` */
  financeExpenseCountToday?: number;
  /** Sum spent on category `food` this calendar month */
  financeFoodSpendMonth?: number;
  /** Student */
  studySessionsToday?: number;
  studySessionsYesterday?: number;
  /** Days since a day with ≥1 logged study session */
  studyDaysSinceLastSession?: number;
  overdueDeadlineCount?: number;
  hasStudyHistory?: boolean;
  /** Discipline / confidence / generic checklist */
  tasksCompletedToday?: number;
  tasksTotalToday?: number;
  overdueTaskBacklog?: number;
};

const FALLBACK_OPEN = [
  "You opened the app. That's step one.",
  "Let's see what you actually do today.",
] as const;

function seedPick(messages: readonly string[], seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return messages[h % messages.length] ?? messages[0];
}

function financeHasAnyData(state: FinanceState): boolean {
  return state.expenses.length > 0 || state.budget.monthlyTotal > 0;
}

function expensesThisMonthCount(expenses: FinanceState['expenses']): number {
  const prefix = currentMonthPrefix();
  return expenses.filter((e) => e.date.startsWith(prefix)).length;
}

function fmtUsd(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function messageForGym(state: RealityCheckUserState): { message: string; category: RealityCheckCategory } {
  const logs = state.gymSessionLogs ?? [];
  const seed = `${state.todayStr}|${state.streakDays}|${logs.length}`;

  if (logs.length === 0) {
    return { message: 'No data. No discipline.', category: 'neutral' };
  }

  const input = buildGymRealityInputFromLogs(logs, state.todayStr, state.streakDays);

  if (input.skippedWorkoutToday) {
    return {
      message: 'You quit mid-session today. The log remembers.',
      category: 'warning',
    };
  }
  if (input.daysSinceLastComplete >= 3) {
    return { message: 'You skipped again. This is becoming your standard.', category: 'missed_lazy' };
  }
  if (input.volumeTrend === 'up') {
    return { message: "Better than last time. That's the baseline now.", category: 'progress' };
  }
  if (input.volumeTrend === 'down') {
    return { message: "You got worse. That didn't happen by accident.", category: 'regression' };
  }
  if (input.streakDays >= 3 && input.daysSinceLastComplete <= 1 && input.lastOutcome === 'completed') {
    return { message: "You're consistent. Don't get comfortable.", category: 'consistency' };
  }

  return {
    message: seedPick(
      [
        'Show up, finish clean, log the work.',
        'No rep logged, no argument won. Get after it.',
      ],
      seed
    ),
    category: 'neutral',
  };
}

function messageForMoney(state: RealityCheckUserState): { message: string; category: RealityCheckCategory } {
  const s = state.financeState;
  const spent = state.spentMonth ?? 0;
  const seed = `${state.todayStr}|${spent}|${state.streakDays}`;

  if (!s || !financeHasAnyData(s)) {
    return { message: 'No data. No discipline.', category: 'neutral' };
  }

  const gap = daysSinceLastFinanceTouch(s.streak.lastActivityDate);
  const cap = s.budget.monthlyTotal;
  const pct = cap > 0 ? Math.round((spent / cap) * 100) : 0;
  const { start: wStart, end: wEnd } = weekRangeLocal();
  const { start: pStart, end: pEnd } = previousWeekRangeLocal();
  const thisWeek = spentInWeekRange(s.expenses, wStart, wEnd);
  const lastWeek = spentInWeekRange(s.expenses, pStart, pEnd);
  const monthTx = expensesThisMonthCount(s.expenses);

  if (gap >= 3) {
    return {
      message: 'You ghosted your ledger again. That habit shows up in your balance.',
      category: 'missed_lazy',
    };
  }

  if (cap > 0 && pct >= 100) {
    return { message: "Budget's blown. Keep spending and you're choosing the mess.", category: 'warning' };
  }
  if (cap > 0 && pct >= 88) {
    return { message: "You're in the red zone. One more 'small' buy is self-sabotage.", category: 'warning' };
  }
  if (cap > 0 && pct >= 70 && pct < 88) {
    return { message: "You're trending over budget already.", category: 'warning' };
  }

  const todayLogs = state.financeExpenseCountToday ?? 0;
  const foodMonth = state.financeFoodSpendMonth;
  if (foodMonth !== undefined && foodMonth >= 40) {
    return {
      message: `You spent ${fmtUsd(foodMonth)} on food. That wasn't the plan.`,
      category: 'warning',
    };
  }
  if (monthTx > 0 && todayLogs === 0 && gap < 3) {
    return {
      message: "You haven't logged anything today. That doesn't mean you didn't spend.",
      category: 'warning',
    };
  }
  if (todayLogs >= 2) {
    return {
      message: "You tracked everything today. That's discipline.",
      category: 'consistency',
    };
  }
  if (lastWeek > 0 && thisWeek > lastWeek * 1.12) {
    return {
      message: "You're spending harder than last week. That didn't happen by accident.",
      category: 'regression',
    };
  }
  if (lastWeek > 0 && thisWeek < lastWeek * 0.88 && thisWeek >= 0) {
    return { message: "Better than last week. That's the baseline now.", category: 'progress' };
  }
  if (cap > 0 && pct < 55 && spent > 0) {
    return { message: "You're consistent. Don't get comfortable.", category: 'consistency' };
  }
  if (monthTx === 0 && spent === 0) {
    return { message: 'No data. No discipline.', category: 'neutral' };
  }

  return {
    message: seedPick(
      ['The numbers are in front of you. Execute like you mean it.', "Log it or it didn't happen."],
      seed
    ),
    category: 'neutral',
  };
}

function messageForSchool(state: RealityCheckUserState): { message: string; category: RealityCheckCategory } {
  const overdue = state.overdueDeadlineCount ?? 0;
  const gap = state.studyDaysSinceLastSession ?? 999;
  const todayS = state.studySessionsToday ?? 0;
  const yestS = state.studySessionsYesterday ?? 0;
  const seed = `${state.todayStr}|${todayS}|${yestS}|${gap}`;
  const hasStudySignals = state.hasStudyHistory ?? false;
  const hasTasks = (state.tasksTotalToday ?? 0) > 0;

  const hasData = hasStudySignals || overdue > 0 || hasTasks;

  if (!hasData) {
    return { message: 'No data. No discipline.', category: 'neutral' };
  }

  if (overdue > 0) {
    return {
      message:
        overdue === 1
          ? "A deadline slipped. That's not the calendar — that's you."
          : `${overdue} deadlines in the rearview. Clean it up.`,
      category: 'warning',
    };
  }
  if (!hasStudySignals && hasTasks) {
    return messageForDefaultModes(state);
  }
  if (hasStudySignals && gap >= 3) {
    return { message: 'You skipped again. This is becoming your standard.', category: 'missed_lazy' };
  }
  if (yestS > 0 && todayS > yestS) {
    return { message: "Better than last time. That's the baseline now.", category: 'progress' };
  }
  if (yestS > 0 && todayS < yestS) {
    return { message: "You got worse. That didn't happen by accident.", category: 'regression' };
  }
  if (state.streakDays >= 3 && gap <= 1) {
    return { message: "You're consistent. Don't get comfortable.", category: 'consistency' };
  }

  return {
    message: seedPick(
      ['Focus blocks count. Stack them honestly.', "Open the books. The grade won't negotiate."],
      seed
    ),
    category: 'neutral',
  };
}

function messageForDefaultModes(state: RealityCheckUserState): { message: string; category: RealityCheckCategory } {
  const total = state.tasksTotalToday ?? 0;
  const done = state.tasksCompletedToday ?? 0;
  const missed = total > 0 ? total - done : 0;
  const backlog = state.overdueTaskBacklog ?? 0;
  const rate = total > 0 ? Math.round((done / total) * 100) : 0;
  const seed = `${state.todayStr}|${done}|${total}|${state.streakDays}`;

  const hasData = total > 0 || state.streakDays > 0 || backlog > 0;

  if (!hasData) {
    return {
      message: seedPick(['No data. No discipline.', ...FALLBACK_OPEN], seed),
      category: 'neutral',
    };
  }

  if (backlog > 0) {
    return {
      message:
        backlog === 1
          ? "Old task still sitting there. That's a choice."
          : `${backlog} overdue items. You’re carrying dead weight.`,
      category: 'warning',
    };
  }
  if (total > 0 && missed === total) {
    return { message: 'You skipped again. This is becoming your standard.', category: 'missed_lazy' };
  }
  if (total > 0 && rate < 40) {
    return { message: "You got worse. That didn't happen by accident.", category: 'regression' };
  }
  if (total > 0 && rate === 100) {
    return { message: "Better than last time. That's the baseline now.", category: 'progress' };
  }
  if (state.streakDays >= 3 && total > 0 && rate >= 80) {
    return { message: "You're consistent. Don't get comfortable.", category: 'consistency' };
  }

  return { message: seedPick(FALLBACK_OPEN, seed), category: 'neutral' };
}

/**
 * Single entry: mode-aware Reality Check line for the hero.
 */
export function getRealityCheckMessage(
  modeId: ModeId,
  state: RealityCheckUserState
): { message: string; category: RealityCheckCategory } {
  switch (modeId) {
    case 'gym':
      return messageForGym(state);
    case 'money':
      return messageForMoney(state);
    case 'school':
      return messageForSchool(state);
    default:
      return messageForDefaultModes(state);
  }
}
