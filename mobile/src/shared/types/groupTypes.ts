import type { ModeId } from '@/shared/data/modes';

export interface Group {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
}

export interface GroupMember {
  id: string;
  userName: string;
  avatarUrl?: string;
  groupId: string;
}

export interface GroupLeaderboardEntry {
  userId: string;
  groupId: string;
  /** Total points / score within the group. */
  score: number;
  /** Current personal streak inside this group. */
  streak: number;
}

export interface GroupStreak {
  id: string;
  groupId: string;
  /** Shared streak for the whole group. */
  current: number;
  longest: number;
}

export type GroupActivityType = 'task_completed' | 'streak_extended' | 'new_member';

export interface GroupActivity {
  id: string;
  groupId: string;
  userId: string;
  type: GroupActivityType;
  modeId?: ModeId;
  message: string;
  createdAt: string;
}

