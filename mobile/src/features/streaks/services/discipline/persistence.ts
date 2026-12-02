/**
 * Persistence for global check-in, gym session outcomes, and cached scores.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { notifyAchievementProgressChanged } from '@/features/streaks/services/achievementEvents';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { DisciplineDayMeta, DisciplineStateV1 } from '@/features/streaks/services/discipline/types';
import { DEFAULT_DISCIPLINE_STATE } from '@/features/streaks/services/discipline/types';
import { logger } from '@/shared/services/logger';

const MAX_CHECKIN_DATES = 120;

function parseState(raw: string): DisciplineStateV1 {
  try {
    const p = JSON.parse(raw) as Partial<DisciplineStateV1>;
    const merged: DisciplineStateV1 = {
      ...DEFAULT_DISCIPLINE_STATE,
      version: 1,
      checkInDates: Array.isArray(p.checkInDates)
        ? p.checkInDates.filter((x): x is string => typeof x === 'string')
        : [],
      dayMeta:
        p.dayMeta && typeof p.dayMeta === 'object'
          ? (p.dayMeta as Record<string, DisciplineDayMeta>)
          : {},
      scoreByDate:
        p.scoreByDate && typeof p.scoreByDate === 'object'
          ? (p.scoreByDate as Record<string, number>)
          : {},
    };
    return merged;
  } catch (error) {
    logger.debug('disciplinePersistence.parseState', error);
    return { ...DEFAULT_DISCIPLINE_STATE };
  }
}

export async function getDisciplineState(): Promise<DisciplineStateV1> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.disciplineState);
  if (raw == null) return { ...DEFAULT_DISCIPLINE_STATE };
  return parseState(raw);
}

export async function setDisciplineState(state: DisciplineStateV1): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.disciplineState, JSON.stringify(state));
  notifyAchievementProgressChanged();
}

function pruneCheckIns(dates: string[]): string[] {
  const uniq = [...new Set(dates)].sort();
  if (uniq.length <= MAX_CHECKIN_DATES) return uniq;
  return uniq.slice(-MAX_CHECKIN_DATES);
}

export async function hasGlobalCheckInForDate(dateStr: string): Promise<boolean> {
  const s = await getDisciplineState();
  return s.checkInDates.includes(dateStr);
}

/** Idempotent per calendar day. */
export async function recordGlobalCheckIn(dateStr: string): Promise<void> {
  const s = await getDisciplineState();
  if (s.checkInDates.includes(dateStr)) return;
  const next: DisciplineStateV1 = {
    ...s,
    checkInDates: pruneCheckIns([...s.checkInDates, dateStr]),
  };
  await setDisciplineState(next);
}

/** User checked off an exercise during an active gym session (toggle to done). */
export async function recordGymExerciseCheckoff(dateStr: string): Promise<void> {
  const s = await getDisciplineState();
  const prev = s.dayMeta[dateStr] ?? {};
  const nextMeta: DisciplineDayMeta = {
    ...prev,
    gymExercisesCheckedToday: (prev.gymExercisesCheckedToday ?? 0) + 1,
  };
  const next: DisciplineStateV1 = {
    ...s,
    dayMeta: { ...s.dayMeta, [dateStr]: nextMeta },
  };
  await setDisciplineState(next);
}

export async function recordWorkoutOutcome(
  dateStr: string,
  outcome: 'started' | 'completed' | 'abandoned'
): Promise<void> {
  const s = await getDisciplineState();
  const prev = s.dayMeta[dateStr] ?? {};
  const nextMeta: DisciplineDayMeta = { ...prev };
  if (outcome === 'started') {
    nextMeta.workoutsStarted = (nextMeta.workoutsStarted ?? 0) + 1;
  } else if (outcome === 'completed') {
    nextMeta.workoutsCompleted = (nextMeta.workoutsCompleted ?? 0) + 1;
  } else {
    nextMeta.workoutsAbandoned = (nextMeta.workoutsAbandoned ?? 0) + 1;
  }
  const next: DisciplineStateV1 = {
    ...s,
    dayMeta: { ...s.dayMeta, [dateStr]: nextMeta },
  };
  await setDisciplineState(next);
}

export async function cacheScoreForDate(dateStr: string, score: number): Promise<void> {
  const s = await getDisciplineState();
  const next: DisciplineStateV1 = {
    ...s,
    scoreByDate: { ...s.scoreByDate, [dateStr]: score },
  };
  await setDisciplineState(next);
}

/** Oldest → newest, for simple week charts (null days had no cached score yet). */
export function scoreSeriesLastDays(
  scoreByDate: Record<string, number>,
  endDateStr: string,
  days = 7
): { dateStr: string; score: number | null }[] {
  const end = new Date(endDateStr + 'T12:00:00');
  const out: { dateStr: string; score: number | null }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const v = scoreByDate[dateStr];
    out.push({ dateStr, score: typeof v === 'number' && !Number.isNaN(v) ? v : null });
  }
  return out;
}

/** Average of stored scores for the last `days` calendar days ending at `endDateStr` (inclusive). */
export function weeklyAverageFromScores(
  scoreByDate: Record<string, number>,
  endDateStr: string,
  days = 7
): number | null {
  const end = new Date(endDateStr + 'T12:00:00');
  const values: number[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const v = scoreByDate[key];
    if (typeof v === 'number' && !Number.isNaN(v)) values.push(v);
  }
  if (values.length < 3) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}
