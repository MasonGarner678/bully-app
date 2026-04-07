/**
 * Collects metrics from local task keys, streak, discipline, and finance — recalculates any time.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task } from '@/shared/data/mock';
import type { ModeId } from '@/shared/data/modes';
import { getFinanceState } from '@/features/finance/services/financeStorage';
import { addDaysToDateStr } from '@/features/dashboard/services/taskDateUtils';
import { getTodayDateStr, getTasksForDate } from '@/features/dashboard/services/taskStorage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { getStreak } from '@/features/streaks/services/streakStorage';
import { getDisciplineState, hasGlobalCheckInForDate } from '@/features/streaks/services/discipline/persistence';
import type { AchievementMetrics } from '@/features/streaks/services/achievementTypes';

function modeBucket(mode: ModeId): keyof AchievementMetrics['completedByMode'] | null {
  if (mode === 'gym' || mode === 'school' || mode === 'money') return mode;
  return null;
}

async function countSchoolConsecutiveFromToday(todayStr: string, maxScan = 120): Promise<number> {
  let n = 0;
  for (let i = 0; i < maxScan; i++) {
    const d = addDaysToDateStr(todayStr, -i);
    const tasks = (await getTasksForDate(d)) ?? [];
    const hit = tasks.some((t) => t.completed && t.mode === 'school');
    if (!hit) break;
    n++;
  }
  return n;
}

async function countModeActiveInRollingWindow(
  todayStr: string,
  mode: keyof AchievementMetrics['modeActiveDaysRolling7'],
  windowDays: number
): Promise<number> {
  let c = 0;
  for (let i = 0; i < windowDays; i++) {
    const d = addDaysToDateStr(todayStr, -i);
    const tasks = (await getTasksForDate(d)) ?? [];
    if (tasks.some((t) => t.completed && modeBucket(t.mode) === mode)) c++;
  }
  return c;
}

export async function collectAchievementMetrics(): Promise<AchievementMetrics> {
  const keys = await AsyncStorage.getAllKeys();
  const prefix = STORAGE_KEYS.tasksPrefix;
  const taskKeys = keys.filter((k) => k.startsWith(prefix));

  let totalTasksCompleted = 0;
  const completedByMode: AchievementMetrics['completedByMode'] = {
    gym: 0,
    school: 0,
    money: 0,
  };

  for (const key of taskKeys) {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) continue;
    let tasks: Task[] = [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      tasks = Array.isArray(parsed) ? (parsed as Task[]) : [];
    } catch {
      continue;
    }
    for (const t of tasks) {
      if (!t.completed) continue;
      totalTasksCompleted++;
      const b = modeBucket(t.mode);
      if (b) completedByMode[b] += 1;
    }
  }

  const streak = await getStreak();
  const disc = await getDisciplineState();
  const totalCheckIns = disc.checkInDates?.length ?? 0;
  let disciplineScorePeak = 0;
  if (disc.scoreByDate && typeof disc.scoreByDate === 'object') {
    for (const v of Object.values(disc.scoreByDate)) {
      if (typeof v === 'number' && !Number.isNaN(v)) {
        disciplineScorePeak = Math.max(disciplineScorePeak, v);
      }
    }
  }

  const todayDateStr = getTodayDateStr();
  const todayTasks = (await getTasksForDate(todayDateStr)) ?? [];
  const tasksCompletedToday = todayTasks.filter((t) => t.completed).length;
  const todayTasksTotal = todayTasks.length;
  const todayCompletionRate =
    todayTasksTotal > 0 ? Math.round((tasksCompletedToday / todayTasksTotal) * 100) : 0;
  const checkedInToday = await hasGlobalCheckInForDate(todayDateStr);

  const finance = await getFinanceState();
  const financeNoOverspendStreak = finance.miniStreaks?.no_overspend?.current ?? 0;

  const [gym7, school7, money7, schoolConsecutiveDays] = await Promise.all([
    countModeActiveInRollingWindow(todayDateStr, 'gym', 7),
    countModeActiveInRollingWindow(todayDateStr, 'school', 7),
    countModeActiveInRollingWindow(todayDateStr, 'money', 7),
    countSchoolConsecutiveFromToday(todayDateStr),
  ]);

  return {
    totalTasksCompleted,
    completedByMode,
    streakLongest: streak.longest,
    streakCurrent: streak.current,
    streakLastFullDayDate: streak.lastCompletedDate ?? null,
    totalCheckIns,
    disciplineScorePeak,
    todayDateStr,
    checkedInToday,
    tasksCompletedToday,
    todayTasksTotal,
    todayCompletionRate,
    modeActiveDaysRolling7: {
      gym: gym7,
      school: school7,
      money: money7,
    },
    schoolConsecutiveDays,
    financeNoOverspendStreak,
  };
}
