/**
 * Mock data for MVP. Replace with real state/API later.
 */

import type { ModeId } from './modes';

export interface Task {
  id: string;
  title: string;
  mode: ModeId;
  completed: boolean;
  dueDate: string;
  difficulty: 'easy' | 'medium' | 'hard';
  createdAt: string;
}

export interface StreakStats {
  current: number;
  longest: number;
  lastCompletedDate: string | null;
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

