/**
 * Mock data for MVP. Replace with real state/API later.
 */

import type { ModeId } from './modes';
import type { Group, GroupActivity, GroupLeaderboardEntry, GroupStreak } from '@/shared/types/groupTypes';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRecurrence = 'none' | 'daily' | 'weekly';

export interface Task {
  id: string;
  title: string;
  mode: ModeId;
  completed: boolean;
  dueDate: string;
  difficulty: 'easy' | 'medium' | 'hard';
  createdAt: string;
  /** Checklist priority (defaults from difficulty if missing). */
  priority?: TaskPriority;
  /** Recurring tasks roll or repeat per taskStorage rules. */
  recurrence?: TaskRecurrence;
  /** YYYY-MM-DD AsyncStorage bucket this row was read from (set at runtime for overdue rows). */
  sourceDate?: string;
  /** Optional: for future group accountability */
  groupId?: string;
}

export interface StreakStats {
  current: number;
  longest: number;
  lastCompletedDate: string | null;
  /** Optional: for future group accountability */
  groupId?: string;
}

export interface DailySummary {
  date: string;
  completed: number;
  total: number;
  missed: number;
}

export const MOCK_STREAK: StreakStats = {
  current: 5,
  longest: 12,
  lastCompletedDate: '2025-03-10',
};

export const MOCK_DAILY_SUMMARY: DailySummary = {
  date: '2025-03-11',
  completed: 2,
  total: 4,
  missed: 2,
};

export const MOCK_TASKS: Task[] = [
  {
    id: '1',
    title: 'Hit the gym',
    mode: 'gym',
    completed: true,
    dueDate: '2025-03-11',
    difficulty: 'medium',
    createdAt: '2025-03-11T06:00:00Z',
  },
  {
    id: '2',
    title: 'Log expenses',
    mode: 'money',
    completed: true,
    dueDate: '2025-03-11',
    difficulty: 'easy',
    createdAt: '2025-03-11T07:00:00Z',
  },
  {
    id: '3',
    title: '2 hours deep work',
    mode: 'school',
    completed: false,
    dueDate: '2025-03-11',
    difficulty: 'hard',
    createdAt: '2025-03-11T08:00:00Z',
  },
  {
    id: '4',
    title: 'Evening review',
    mode: 'discipline',
    completed: false,
    dueDate: '2025-03-11',
    difficulty: 'easy',
    createdAt: '2025-03-11T20:00:00Z',
  },
];

// Architecture-only mocks for future group accountability features.
export const MOCK_GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Ruthless Morning Crew',
    description: 'Daily check-ins before 8am. No excuses.',
    memberCount: 5,
  },
];

export const MOCK_GROUP_STREAKS: GroupStreak[] = [
  {
    id: 'gs1',
    groupId: 'g1',
    current: 3,
    longest: 10,
  },
];

export const MOCK_GROUP_LEADERBOARD: GroupLeaderboardEntry[] = [
  { userId: 'u1', groupId: 'g1', score: 120, streak: 5 },
  { userId: 'u2', groupId: 'g1', score: 90, streak: 3 },
];

export const MOCK_GROUP_ACTIVITY: GroupActivity[] = [
  {
    id: 'ga1',
    groupId: 'g1',
    userId: 'u1',
    type: 'task_completed',
    modeId: 'gym',
    message: 'Finished all gym tasks for today.',
    createdAt: new Date().toISOString(),
  },
];


