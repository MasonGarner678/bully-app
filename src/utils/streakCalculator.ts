/**
 * Streak calculation utilities (date-based logic).
 */

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function yesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function dateStringDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

/**
 * Whether the user has already logged for the given date (for streak rules).
 */
export function hasLoggedOnDate(
  lastCompletedDate: string | null,
  date: string
): boolean {
  return lastCompletedDate === date;
}

/**
 * Whether the user missed yesterday (streak should reset if they don't log today).
 */
export function missedYesterday(lastCompletedDate: string | null): boolean {
  if (!lastCompletedDate) return true;
  return lastCompletedDate < yesterdayString();
}

/**
 * Number of consecutive days from lastCompletedDate going backward.
 * Assumes we only store last_completed_date and current_streak; streak is updated on each log.
 */
export function isConsecutiveDay(lastCompletedDate: string, activityDate: string): boolean {
  const last = new Date(lastCompletedDate).getTime();
  const act = new Date(activityDate).getTime();
  const diffDays = Math.round((act - last) / ONE_DAY_MS);
  return diffDays === 1;
}
