/**
 * Collects metrics from local task keys, streak, and discipline state — recalculates any time.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task } from '@/data/mock';
import type { ModeId } from '@/data/modes';
import { STORAGE_KEYS } from '@/lib/storage';
import { getStreak } from '@/lib/streakStorage';
import { getDisciplineState } from '@/lib/discipline/persistence';
import type { AchievementMetrics } from '@/lib/achievementTypes';

function modeBucket(mode: ModeId): keyof AchievementMetrics['completedByMode'] | null {
  if (mode === 'gym' || mode === 'school' || mode === 'money') return mode;
  return null;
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

  return {
    totalTasksCompleted,
    completedByMode,
    streakLongest: streak.longest,
    streakCurrent: streak.current,
    totalCheckIns,
    disciplineScorePeak,
  };
}
