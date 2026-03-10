import {
  getStreak,
  updateStreak,
  resetStreak,
  logStudySession as apiLogStudySession,
  logWorkout as apiLogWorkout,
  getStudySessionsByDateRange,
  getWorkoutsByDateRange,
} from './api';
import type { ModeType } from '@/types/modeTypes';

const TODAY = () => new Date().toISOString().slice(0, 10);
const YESTERDAY = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Compute what the new streak should be:
 * - If user already logged today -> no change (idempotent), return current.
 * - If user logged yesterday -> current + 1.
 * - If user missed yesterday -> reset to 1 (today's log).
 */
export function computeNextStreak(
  currentStreak: number,
  lastCompletedDate: string | null,
  activityDate: string
): number {
  const today = TODAY();
  const yesterday = YESTERDAY();

  if (activityDate > today) return currentStreak;
  if (lastCompletedDate === activityDate) return currentStreak; // already logged this day
  if (lastCompletedDate === today) return currentStreak; // already logged today

  if (!lastCompletedDate) return 1;
  if (activityDate === today && lastCompletedDate === yesterday) return currentStreak + 1;
  if (activityDate === today) return 1; // missed days in between
  if (activityDate === yesterday && lastCompletedDate < yesterday) return currentStreak + 1;
  if (activityDate === yesterday) return 1;
  return 1;
}

/**
 * Check if streak should reset (e.g. user missed yesterday).
 */
export function shouldResetStreak(lastCompletedDate: string | null): boolean {
  if (!lastCompletedDate) return false;
  const yesterday = YESTERDAY();
  const today = TODAY();
  return lastCompletedDate < yesterday;
}

/**
 * Log study session and update streak for student mode.
 */
export async function logStudySessionAndUpdateStreak(
  userId: string,
  subject: string,
  duration_minutes: number,
  session_date: string
): Promise<{ session: Awaited<ReturnType<typeof apiLogStudySession>>; newStreak: number }> {
  const session = await apiLogStudySession({ subject, duration_minutes, session_date });
  if (!session) return { session: null, newStreak: 0 };

  const streakRow = await getStreak(userId, 'student');
  const current = streakRow?.current_streak ?? 0;
  const lastDate = streakRow?.last_completed_date ?? null;
  const newStreak = computeNextStreak(current, lastDate, session_date);
  await updateStreak(userId, 'student', newStreak, session_date);

  return { session, newStreak };
}

/**
 * Log workout and update streak for gym mode.
 */
export async function logWorkoutAndUpdateStreak(
  userId: string,
  workout_name: string,
  workout_date: string,
  notes?: string
): Promise<{ workout: Awaited<ReturnType<typeof apiLogWorkout>>; newStreak: number }> {
  const workout = await apiLogWorkout({ workout_name, workout_date, notes });
  if (!workout) return { workout: null, newStreak: 0 };

  const streakRow = await getStreak(userId, 'gym');
  const current = streakRow?.current_streak ?? 0;
  const lastDate = streakRow?.last_completed_date ?? null;
  const newStreak = computeNextStreak(current, lastDate, workout_date);
  await updateStreak(userId, 'gym', newStreak, workout_date);

  return { workout, newStreak };
}

/**
 * Get streak for display; optionally check if missed yesterday (for reset logic).
 */
export async function getStreakForMode(
  userId: string,
  modeType: 'student' | 'gym'
): Promise<{ current: number; lastCompletedDate: string | null; shouldReset: boolean }> {
  const row = await getStreak(userId, modeType);
  const current = row?.current_streak ?? 0;
  const lastCompletedDate = row?.last_completed_date ?? null;
  const shouldReset = shouldResetStreak(lastCompletedDate);
  return { current, lastCompletedDate, shouldReset };
}

/**
 * Reset streak (e.g. after missed day or when not using streak save).
 */
export async function resetStreakForMode(
  userId: string,
  modeType: 'student' | 'gym'
): Promise<void> {
  await resetStreak(userId, modeType);
}
