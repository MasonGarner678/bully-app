/**
 * Hook for today's tasks: local state, persistence, completion toggle.
 * Progress summary (completed/total) is derived from state.
 * Architecture: replace getTasksForDate/setTasksForDate with API calls later for backend sync.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { Task } from '@/data/mock';
import {
  getTasksForDate,
  setTasksForDate,
  getTodayDateStr,
  getDefaultTasksForDate,
} from '@/lib/taskStorage';

export interface TodayTasksSummary {
  completed: number;
  total: number;
  missed: number;
  completionRate: number;
}

export function useTodayTasks(): {
  tasks: Task[];
  summary: TodayTasksSummary;
  toggleTask: (task: Task) => void;
  isLoading: boolean;
  refresh: () => Promise<void>;
} {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    const dateStr = getTodayDateStr();
    const stored = await getTasksForDate(dateStr);
    if (stored != null && stored.length > 0) {
      setTasks(stored);
    } else {
      const seed = getDefaultTasksForDate(dateStr);
      await setTasksForDate(dateStr, seed);
      setTasks(seed);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      load().then(() => {
        if (!cancelled) setIsLoading(false);
      });
      return () => { cancelled = true; };
    }, [load])
  );

  const toggleTask = useCallback((task: Task) => {
    setTasks((prev) => {
      const next = prev.map((t) =>
        t.id === task.id ? { ...t, completed: !t.completed } : t
      );
      const dateStr = getTodayDateStr();
      setTasksForDate(dateStr, next);
      return next;
    });
  }, []);

  const completed = tasks.filter((t) => t.completed).length;
  const total = tasks.length;
  const missed = total > 0 ? total - completed : 0;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const summary: TodayTasksSummary = {
    completed,
    total,
    missed,
    completionRate,
  };

  return {
    tasks,
    summary,
    toggleTask,
    isLoading,
    refresh: load,
  };
}
