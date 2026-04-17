/**
 * Student dashboard: pool of lines for rotating reality card (school mode).
 */

import { getRealityCheckMessage, type RealityCheckUserState } from '@/shared/services/realityCheckEngine';
import type { StudySessionsMap } from '@/features/student/services/studyProgressStorage';
import { consecutiveStudyDaysEndingAt, longestStudyStreakDays, sessionsInRollingDays } from '@/features/student/services/studentStudyStreak';

function yesterdayStr(todayStr: string): string {
  const d = new Date(todayStr + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildStudentRealityUserState(input: {
  todayStr: string;
  streakDays: number;
  sessionsByDate: StudySessionsMap;
  overdueDeadlineCount: number;
  hasStudyHistory: boolean;
}): RealityCheckUserState {
  const y = yesterdayStr(input.todayStr);
  return {
    todayStr: input.todayStr,
    streakDays: input.streakDays,
    studySessionsToday: input.sessionsByDate[input.todayStr]?.sessions ?? 0,
    studySessionsYesterday: input.sessionsByDate[y]?.sessions ?? 0,
    studyDaysSinceLastSession: daysSinceLastStudyDay(input.sessionsByDate, input.todayStr),
    overdueDeadlineCount: input.overdueDeadlineCount,
    hasStudyHistory: input.hasStudyHistory,
  };
}

function daysSinceLastStudyDay(map: StudySessionsMap, todayStr: string): number {
  const d = new Date(todayStr + 'T12:00:00');
  for (let i = 0; i < 120; i++) {
    const key = d.toISOString().slice(0, 10);
    if ((map[key]?.sessions ?? 0) > 0) return i;
    d.setDate(d.getDate() - 1);
  }
  return 120;
}

export function buildStudentHeroRealityPool(input: {
  todayStr: string;
  disciplineStreakDays: number;
  sessionsByDate: StudySessionsMap;
  overdueDeadlineCount: number;
  hasStudyHistory: boolean;
}): string[] {
  const u = buildStudentRealityUserState({
    todayStr: input.todayStr,
    streakDays: input.disciplineStreakDays,
    sessionsByDate: input.sessionsByDate,
    overdueDeadlineCount: input.overdueDeadlineCount,
    hasStudyHistory: input.hasStudyHistory,
  });
  const primary = getRealityCheckMessage('school', u).message;
  const pool: string[] = [primary];

  const studyStreak = consecutiveStudyDaysEndingAt(input.sessionsByDate, input.todayStr);
  const week = sessionsInRollingDays(input.sessionsByDate, input.todayStr, 7);
  const longest = longestStudyStreakDays(input.sessionsByDate);

  const extras: string[] = [];
  if (studyStreak >= 2) {
    extras.push(`${studyStreak}-day study chain. Skip today and it’s a story, not a streak.`);
  }
  if (week >= 3) {
    extras.push(`${week} focus blocks this week. That’s how boring wins.`);
  }
  if (longest >= 3 && studyStreak === 0 && week === 0) {
    extras.push(`Longest run was ${longest} days — nostalgia doesn’t pass exams.`);
  }
  if (input.overdueDeadlineCount > 0) {
    extras.push(
      input.overdueDeadlineCount === 1
        ? 'One deadline is already behind you. Fix the next before it joins.'
        : `${input.overdueDeadlineCount} overdue. Calendar’s not the villain.`
    );
  }

  for (const x of extras) {
    if (x && x !== primary && !pool.includes(x)) pool.push(x);
  }
  return pool.slice(0, 5);
}
