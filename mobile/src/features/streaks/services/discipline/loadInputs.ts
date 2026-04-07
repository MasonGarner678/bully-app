/**
 * Assembles discipline score inputs from existing task / study / finance / discipline storage.
 */

import type { Task } from '@/shared/data/mock';
import type { FinanceState } from '@/features/finance/types/finance';
import { getTasksForDate } from '@/features/dashboard/services/taskStorage';
import { getStudySessions } from '@/features/student/services/studyProgressStorage';
import { spentThisMonth } from '@/features/finance/services/financeMetrics';
import { getDisciplineState } from '@/features/streaks/services/discipline/persistence';
import type { DisciplineScoreInputs } from '@/features/streaks/services/discipline/types';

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
