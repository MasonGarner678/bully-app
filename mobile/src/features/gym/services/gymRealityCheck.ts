/**
 * Deterministic gym Reality Check from stored behavior (no randomness).
 */

import type { SessionLogEntry } from '@/features/gym/services/gymOsStorage';

export type GymRealityInput = {
  todayStr: string;
  /** User abandoned or left a session today. */
  skippedWorkoutToday: boolean;
  /** Full days since last *completed* logged session (0 = completed today or unknown). */
  daysSinceLastComplete: number;
  /** Last finished session outcome (any day). */
  lastOutcome: 'completed' | 'abandoned' | null;
  /** Volume trend: last completed vs previous completed (same or any workout). */
  volumeTrend: 'up' | 'down' | 'flat' | 'unknown';
  streakDays: number;
};

function volumeTrendFromLogs(logs: SessionLogEntry[]): 'up' | 'down' | 'flat' | 'unknown' {
  const done = logs.filter((l) => l.outcome === 'completed');
  if (done.length < 2) return 'unknown';
  const asc = [...done].sort((a, b) => {
    const c = a.date.localeCompare(b.date);
    return c !== 0 ? c : a.workoutId.localeCompare(b.workoutId);
  });
  const prev = asc[asc.length - 2];
  const last = asc[asc.length - 1];
  if (!prev || !last) return 'unknown';
  if (last.volume > prev.volume * 1.02) return 'up';
  if (last.volume < prev.volume * 0.98) return 'down';
  return 'flat';
}

function daysSinceLastComplete(logs: SessionLogEntry[], todayStr: string): number {
  const completed = logs
    .filter((l) => l.outcome === 'completed')
    .sort((a, b) => b.date.localeCompare(a.date));
  const last = completed[0];
  if (!last) return 999;
  if (last.date === todayStr) return 0;
  const lastD = new Date(`${last.date}T12:00:00`);
  const t = new Date(`${todayStr}T12:00:00`);
  return Math.max(0, Math.floor((t.getTime() - lastD.getTime()) / 86400000));
}

/** Last gym session outcome for any day (log order = append order). */
export function lastGymLogOutcome(logs: SessionLogEntry[]): 'completed' | 'abandoned' | null {
  if (!logs.length) return null;
  return logs[logs.length - 1]!.outcome;
}

/** True if the most recent session logged *today* was abandoned. */
export function abandonedGymSessionToday(logs: SessionLogEntry[], todayStr: string): boolean {
  const todays = logs.filter((l) => l.date === todayStr);
  if (!todays.length) return false;
  return todays[todays.length - 1]!.outcome === 'abandoned';
}

export function weeklyCompletedWorkouts(logs: SessionLogEntry[], todayStr: string): number {
  const t = new Date(`${todayStr}T12:00:00`).getTime();
  let n = 0;
  for (const l of logs) {
    if (l.outcome !== 'completed') continue;
    const d = new Date(`${l.date}T12:00:00`).getTime();
    const days = (t - d) / 86400000;
    if (days >= 0 && days < 7) n++;
  }
  return n;
}

export function buildGymRealityInputFromLogs(
  logs: SessionLogEntry[],
  todayStr: string,
  streakDays: number
): GymRealityInput {
  return {
    todayStr,
    skippedWorkoutToday: abandonedGymSessionToday(logs, todayStr),
    daysSinceLastComplete: daysSinceLastComplete(logs, todayStr),
    lastOutcome: lastGymLogOutcome(logs),
    volumeTrend: volumeTrendFromLogs(logs),
    streakDays,
  };
}
