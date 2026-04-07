import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { collectAchievementMetrics } from '@/features/streaks/services/achievementMetrics';
import { getStreak } from '@/features/streaks/services/streakStorage';
import { loadAchievementDashboardState } from '@/features/streaks/services/achievementUiState';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { loadDisciplineScoreInputs, computeDisciplineScore } from '@/features/streaks/services/discipline';
import { getFinanceState } from '@/features/finance/services/financeStorage';

export type ProfileAggregate = {
  disciplineScore: number;
  disciplineLabel: string;
  streakCurrent: number;
  streakLongest: number;
  totalTasks: number;
  stickersUnlocked: number;
  stickersTotal: number;
  trophiesUnlocked: number;
  trophiesTotal: number;
  nextUnlockLine: string;
};

export function useProfileAggregate(): {
  data: ProfileAggregate | null;
  loading: boolean;
  refresh: () => Promise<void>;
} {
  const [data, setData] = useState<ProfileAggregate | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const today = getTodayDateStr();
    const [metrics, streak, dash, finance] = await Promise.all([
      collectAchievementMetrics(),
      getStreak(),
      loadAchievementDashboardState(),
      getFinanceState(),
    ]);
    const inputs = await loadDisciplineScoreInputs(today, finance);
    const disc = computeDisciplineScore(inputs);

    const { nextTask } = dash;
    let nextUnlockLine = 'Keep going — next reward is close.';
    if (nextTask.nextThreshold != null) {
      nextUnlockLine = `${metrics.totalTasksCompleted}/${nextTask.nextThreshold} tasks to next sticker`;
    } else if (dash.nextStreak.nextThreshold != null) {
      nextUnlockLine = `${metrics.streakLongest}/${dash.nextStreak.nextThreshold}d best for next streak sticker`;
    }

    setData({
      disciplineScore: disc.score,
      disciplineLabel: disc.statusLabel,
      streakCurrent: streak.current,
      streakLongest: streak.longest,
      totalTasks: metrics.totalTasksCompleted,
      stickersUnlocked: dash.stickerUnlockedCount,
      stickersTotal: dash.stickerTotal,
      trophiesUnlocked: dash.trophyUnlockedCount,
      trophiesTotal: dash.trophyTotal,
      nextUnlockLine,
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      refresh()
        .then(() => {
          if (!cancelled) setLoading(false);
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [refresh])
  );

  return { data, loading, refresh };
}
