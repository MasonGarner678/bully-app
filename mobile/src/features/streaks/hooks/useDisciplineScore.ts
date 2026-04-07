/**
 * Cross-mode Discipline Score: loads inputs from storage, computes 0–100, caches per day.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { FinanceState } from '@/features/finance/types/finance';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import {
  loadDisciplineScoreInputs,
  computeDisciplineScore,
  cacheScoreForDate,
  weeklyAverageFromScores,
  scoreSeriesLastDays,
  getDisciplineState,
} from '@/features/streaks/services/discipline';
import type { DisciplineScoreResult } from '@/features/streaks/services/discipline';
import { spentThisMonth } from '@/features/finance/services/financeMetrics';

const EMPTY: DisciplineScoreResult = {
  score: 0,
  statusLabel: 'No cover',
  breakdown: { checkIn: 0, checklist: 0, gym: 0, student: 0, finance: 0 },
};

function financeFingerprint(state: FinanceState | null): string {
  if (!state) return '';
  return [
    state.expenses.length,
    state.income.length,
    state.budget.monthlyTotal,
    spentThisMonth(state.expenses),
    state.subscriptions?.length ?? 0,
  ].join('|');
}

export function useDisciplineScore(
  financeState: FinanceState | null,
  /** Changes when tasks, study sessions, or gym outcomes change (same-screen updates). */
  activityKey: string
): {
  result: DisciplineScoreResult;
  weeklyAverage: number | null;
  checkedInToday: boolean;
  isLoading: boolean;
  refresh: () => Promise<void>;
  /** True for one tick after score increased vs previous refresh */
  scoreIncreased: boolean;
  consumeScoreIncreased: () => void;
  /** Cached scores for charting (oldest → newest). */
  last7Days: { dateStr: string; score: number | null }[];
} {
  const [result, setResult] = useState<DisciplineScoreResult>(EMPTY);
  const [weeklyAverage, setWeeklyAverage] = useState<number | null>(null);
  const [last7Days, setLast7Days] = useState<{ dateStr: string; score: number | null }[]>([]);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [scoreIncreased, setScoreIncreased] = useState(false);
  const prevScoreRef = useRef<number | null>(null);
  const financeRef = useRef(financeState);
  financeRef.current = financeState;

  const refresh = useCallback(async () => {
    const today = getTodayDateStr();
    const inputs = await loadDisciplineScoreInputs(today, financeRef.current);
    setCheckedInToday(inputs.checkedInToday);
    const next = computeDisciplineScore(inputs);
    const prev = prevScoreRef.current;
    if (prev !== null && next.score > prev) {
      setScoreIncreased(true);
    }
    prevScoreRef.current = next.score;
    setResult(next);
    await cacheScoreForDate(today, next.score);
    const s = await getDisciplineState();
    setWeeklyAverage(weeklyAverageFromScores(s.scoreByDate, today, 7));
    setLast7Days(scoreSeriesLastDays(s.scoreByDate, today, 7));
  }, []);

  const fp = financeFingerprint(financeState);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      refresh().finally(() => {
        if (!cancelled) setIsLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }, [refresh])
  );

  useEffect(() => {
    refresh();
  }, [fp, activityKey, refresh]);

  const consumeScoreIncreased = useCallback(() => {
    setScoreIncreased(false);
  }, []);

  return {
    result,
    weeklyAverage,
    checkedInToday,
    isLoading,
    refresh,
    scoreIncreased,
    consumeScoreIncreased,
    last7Days,
  };
}
