/**
 * Hook for today's tasks: local state, persistence, completion toggle, add task.
 * Tasks are mode-specific; switching modes shows a different checklist.
 * Progress summary (completed/total) is derived from state.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { Task } from '@/data/mock';
import type { ModeId } from '@/data/modes';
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

/** When set (e.g. Gym mode calendar day), load/save tasks for this date instead of today. YYYY-MM-DD. */
export function useTodayTasks(
  selectedModeId: ModeId | null,
  overrideDate: string | null = null
): {
  tasks: Task[];
  summary: TodayTasksSummary;
  toggleTask: (task: Task) => Promise<void>;
  addTask: (title: string) => Promise<void>;
  removeTask: (task: Task) => Promise<void>;
  isLoading: boolean;
  refresh: () => Promise<void>;
} {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const effectiveDateStr = overrideDate ?? getTodayDateStr();

  const load = useCallback(async () => {
    if (selectedModeId == null) {
      setTasks([]);
      setIsLoading(false);
      return;
    }
    const dateStr = effectiveDateStr;
    const all = await getTasksForDate(dateStr);
    const modeTasks = (all ?? []).filter((t) => t.mode === selectedModeId);
    if (modeTasks.length === 0) {
      const defaults = getDefaultTasksForDate(dateStr, selectedModeId);
      const merged = [...(all ?? []), ...defaults];
      await setTasksForDate(dateStr, merged);
      setTasks(defaults);
    } else {
      setTasks(modeTasks);
    }
  }, [selectedModeId, effectiveDateStr]);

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

  const toggleTask = useCallback(
    async (task: Task) => {
      const dateStr = effectiveDateStr;
      const all = await getTasksForDate(dateStr);
      const list = all ?? [];
      const next = list.map((t) =>
        t.id === task.id ? { ...t, completed: !t.completed } : t
      );
      await setTasksForDate(dateStr, next);
      if (selectedModeId === task.mode) {
        setTasks(next.filter((t) => t.mode === selectedModeId));
      }
    },
    [selectedModeId, effectiveDateStr]
  );

  const addTask = useCallback(
    async (title: string) => {
      if (selectedModeId == null) return;
      const dateStr = effectiveDateStr;
      const all = await getTasksForDate(dateStr);
      const list = all ?? [];
      const newTask: Task = {
        id: `${dateStr}-${selectedModeId}-custom-${Date.now()}`,
        title,
        mode: selectedModeId,
        completed: false,
        dueDate: dateStr,
        difficulty: 'medium',
        createdAt: new Date().toISOString(),
      };
      const next = [...list, newTask];
      await setTasksForDate(dateStr, next);
      setTasks(next.filter((t) => t.mode === selectedModeId));
    },
    [selectedModeId, effectiveDateStr]
  );

  const removeTask = useCallback(
    async (task: Task) => {
      const dateStr = effectiveDateStr;
      const all = await getTasksForDate(dateStr);
      const list = all ?? [];
      const next = list.filter((t) => t.id !== task.id);
      await setTasksForDate(dateStr, next);
      if (selectedModeId === task.mode) {
        setTasks(next.filter((t) => t.mode === selectedModeId));
      }
    },
    [selectedModeId, effectiveDateStr]
  );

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
    addTask,
    removeTask,
    isLoading,
    refresh: load,
  };
}
