/**
 * Assembles discipline score inputs from existing task / study / finance / discipline storage.
 */

import type { Task } from '@/data/mock';
import type { FinanceState } from '@/types/finance';
import { getTasksForDate } from '@/lib/taskStorage';
import { getStudySessions } from '@/lib/studyProgressStorage';
import { spentThisMonth } from '@/lib/financeMetrics';
import { getDisciplineState } from '@/lib/discipline/persistence';
import type { DisciplineScoreInputs } from '@/lib/discipline/types';

function countTodayTransactions(state: FinanceState | null, dateStr: string): {
  expensesToday: number;
  incomeToday: number;
} {
  if (!state) return { expensesToday: 0, incomeToday: 0 };
  const expensesToday = state.expenses.filter((e) => e.date === dateStr).length;
  const incomeToday = state.income.filter((e) => e.date === dateStr).length;
  return { expensesToday, incomeToday };
}

export async function loadDisciplineScoreInputs(
  dateStr: string,
  financeState: FinanceState | null
): Promise<DisciplineScoreInputs> {
  const [tasksRaw, studyMap, discipline] = await Promise.all([
    getTasksForDate(dateStr),
    getStudySessions(),
    getDisciplineState(),
  ]);

  const allTasksToday: Task[] = tasksRaw ?? [];
  const studySessionsToday = studyMap[dateStr]?.sessions ?? 0;
  const checkedInToday = discipline.checkInDates.includes(dateStr);
  const dayMeta = discipline.dayMeta[dateStr] ?? {};

  const { expensesToday, incomeToday } = countTodayTransactions(financeState, dateStr);
  const finance =
    financeState != null
      ? {
          expensesToday,
          incomeToday,
          spentMonth: spentThisMonth(financeState.expenses),
          monthlyBudget: financeState.budget.monthlyTotal,
        }
      : null;

  return {
    dateStr,
    checkedInToday,
    allTasksToday,
    studySessionsToday,
    finance,
    dayMeta,
  };
}
