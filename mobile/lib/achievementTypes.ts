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
  totalCheckIns: number;
  disciplineScorePeak: number;
}

export interface AchievementItemView {
  def: AchievementDefinition;
  unlocked: boolean;
  unlockedAtISO: string | null;
  /** 0–1 progress toward this unlock if locked and computable */
  progress?: number;
}
