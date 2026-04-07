/**
 * Achievement domain types — stickers (frequent) vs trophies (rare).
 */

export type AchievementKind = 'sticker' | 'trophy';

export type StickerCategory =
  | 'tasks'
  | 'streak'
  | 'mode_gym'
  | 'mode_school'
  | 'mode_money'
  | 'checkins'
  | 'discipline_peak';

export type TrophyTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'legendary' | 'special';

/** Card lifecycle for retention UI */
export type AchievementCardState = 'locked' | 'in_progress' | 'completed';

export interface StickerDefinition {
  id: string;
  kind: 'sticker';
  title: string;
  /** Short line for grids */
  subtitle: string;
  /** Shown when locked */
  criteria: string;
  category: StickerCategory;
  /** Playful visual — single emoji */
  emoji: string;
  sort: number;
  minTotalTasks?: number;
  minStreakLongest?: number;
  minModeTasks?: { mode: 'gym' | 'school' | 'money'; count: number };
  minCheckIns?: number;
  /** Best single-day discipline score ever cached */
  minDisciplinePeak?: number;
  /** Rolling calendar window (today and prior days): need ≥ N distinct days with ≥1 completed task in mode */
  minModeActiveDaysRolling7?: { mode: 'gym' | 'school' | 'money'; minDays: number };
  /** Finance mini-streak: days under budget (no_overspend) */
  minFinanceNoOverspendStreak?: number;
  /** Consecutive calendar days (from today backward) with ≥1 completed school-mode task */
  minSchoolConsecutiveDays?: number;
}

export interface TrophyDefinition {
  id: string;
  kind: 'trophy';
  title: string;
  criteria: string;
  tier: TrophyTier;
  sort: number;
  /** Minimum count of unlocked stickers (any category) */
  minStickersUnlocked?: number;
  requiresLongestStreak?: number;
  requiresTotalTasks?: number;
  /** At least one completed task historically in gym, school, and money */
  requiresTriMode?: boolean;
  /** At least N completed tasks in each of gym, school, money */
  requiresMinPerMode?: number;
}

export type AchievementDefinition = StickerDefinition | TrophyDefinition;

export interface AchievementMetrics {
  totalTasksCompleted: number;
  completedByMode: Record<'gym' | 'school' | 'money', number>;
  streakLongest: number;
  streakCurrent: number;
  /** Last calendar day (YYYY-MM-DD) user hit a full completion day for streak */
  streakLastFullDayDate: string | null;
  totalCheckIns: number;
  disciplineScorePeak: number;
  todayDateStr: string;
  /** Global discipline check-in recorded for today */
  checkedInToday: boolean;
  tasksCompletedToday: number;
  todayTasksTotal: number;
  todayCompletionRate: number;
  /** Distinct days in the last 7 (including today) with ≥1 completed task in that mode */
  modeActiveDaysRolling7: Record<'gym' | 'school' | 'money', number>;
  /** Longest run of consecutive days from today backward with ≥1 school task */
  schoolConsecutiveDays: number;
  financeNoOverspendStreak: number;
}

export interface AchievementItemView {
  def: AchievementDefinition;
  unlocked: boolean;
  unlockedAtISO: string | null;
  /** 0–1 progress toward this unlock if locked and computable */
  progress?: number;
}

/** Per-item progress for bars and copy */
export type AchievementProgressDetail = {
  current: number;
  target: number;
  /** Short suffix e.g. "days", "tasks" */
  unitLabel: string;
  /** 0–1 */
  ratio: number;
};
