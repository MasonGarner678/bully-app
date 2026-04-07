/**
 * Hook for today's tasks: local state, persistence, completion toggle, add task.
 * Tasks are mode-specific; supports overdue merge, daily consolidation, recurrence.
 */

import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { Task, TaskPriority, TaskRecurrence } from '@/shared/data/mock';
import type { ModeId } from '@/shared/data/modes';
import {
  getTasksForDate,
  setTasksForDate,
  getTodayDateStr,
  getDefaultTasksForDate,
  consolidateDailyRecurringToToday,
  listOverdueTasksForMode,
  sortTasksForDisplay,
  normalizeTask,
} from '@/features/dashboard/services/taskStorage';
import { addDaysToDateStr } from '@/features/dashboard/services/taskDateUtils';

function hasOpenRecurrenceInstance(
  list: Task[],
  due: string,
  template: Task,
  recurrence: 'daily' | 'weekly'
): boolean {
  return list.some(
    (t) =>
      !t.completed &&
      t.dueDate === due &&
      t.mode === template.mode &&
      t.title === template.title &&
      (t.recurrence ?? 'none') === recurrence
  );
}

export interface TodayTasksSummary {
  completed: number;
  total: number;
  missed: number;
  completionRate: number;
  overdueIncomplete: number;
}

export interface AddTaskOptions {
  priority?: TaskPriority;
  recurrence?: TaskRecurrence;
}

/** When set (e.g. Gym mode calendar day), load/save tasks for this date instead of today. YYYY-MM-DD. */
export function useTodayTasks(
  selectedModeId: ModeId | null,
  overrideDate: string | null = null
): {
  tasks: Task[];
  summary: TodayTasksSummary;
  toggleTask: (task: Task) => Promise<void>;
  addTask: (title: string, options?: AddTaskOptions) => Promise<void>;
  removeTask: (task: Task) => Promise<void>;
  updateTaskMeta: (
    task: Task,
    updates: Partial<Pick<Task, 'priority' | 'recurrence'>>
  ) => Promise<void>;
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
    const modeId = selectedModeId;

    if (modeId !== 'gym') {
      await consolidateDailyRecurringToToday(modeId, dateStr);
    }

    const overdue = modeId === 'gym' ? [] : await listOverdueTasksForMode(modeId, dateStr);
    const todayBucket = (await getTasksForDate(dateStr)) ?? [];
    const todayForMode = todayBucket.filter((t) => t.mode === modeId).map(normalizeTask);

    if (todayForMode.length === 0 && overdue.length === 0 && modeId !== 'gym') {
      const defaults = getDefaultTasksForDate(dateStr, modeId);
      const merged = [...todayBucket, ...defaults];
      await setTasksForDate(dateStr, merged);
      const sorted = [...defaults].sort(sortTasksForDisplay);
      setTasks(sorted);
      return;
    }

    const mergedDisplay = [...overdue, ...todayForMode].sort(sortTasksForDisplay);
    setTasks(mergedDisplay);
  }, [selectedModeId, effectiveDateStr]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      load().then(() => {
        if (!cancelled) setIsLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }, [load])
  );

  const toggleTask = useCallback(
    async (task: Task) => {
      const dateStr = effectiveDateStr;
      const bucket = task.sourceDate ?? dateStr;
      const all = (await getTasksForDate(bucket)) ?? [];
      const wasCompleted = all.find((t) => t.id === task.id)?.completed ?? false;
      const nowCompleted = !wasCompleted;
      const next = all.map((t) =>
        t.id === task.id ? normalizeTask({ ...t, completed: !t.completed }) : normalizeTask(t)
      );
      await setTasksForDate(bucket, next);

      if (
        nowCompleted &&
        (task.recurrence ?? 'none') === 'weekly' &&
        selectedModeId != null
      ) {
        const nextDue = addDaysToDateStr(task.dueDate, 7);
        const dest = (await getTasksForDate(nextDue)) ?? [];
        if (hasOpenRecurrenceInstance(dest, nextDue, task, 'weekly')) {
          await load();
          return;
        }
        const clone = normalizeTask({
          ...normalizeTask(task),
          id: `${task.id}-w-${Date.now()}`,
          completed: false,
          dueDate: nextDue,
          createdAt: new Date().toISOString(),
          recurrence: 'weekly',
          sourceDate: undefined,
        });
        await setTasksForDate(nextDue, [...dest.map(normalizeTask), clone]);
      }

      if (nowCompleted && (task.recurrence ?? 'none') === 'daily' && selectedModeId != null) {
        const nextDue = addDaysToDateStr(dateStr, 1);
        const dest = (await getTasksForDate(nextDue)) ?? [];
        if (hasOpenRecurrenceInstance(dest, nextDue, task, 'daily')) {
          await load();
          return;
        }
        const base = normalizeTask(task);
        const clone = normalizeTask({
          ...base,
          id: `${dateStr}-${selectedModeId}-daily-${Date.now()}`,
          completed: false,
          dueDate: nextDue,
          createdAt: new Date().toISOString(),
          recurrence: 'daily',
          sourceDate: undefined,
        });
        await setTasksForDate(nextDue, [...dest.map(normalizeTask), clone]);
      }

      await load();
    },
    [selectedModeId, effectiveDateStr, load]
  );

  const addTask = useCallback(
    async (title: string, options?: AddTaskOptions) => {
      if (selectedModeId == null) return;
      const dateStr = effectiveDateStr;
      const all = (await getTasksForDate(dateStr)) ?? [];
      const priority = options?.priority ?? 'medium';
      const difficulty =
        priority === 'high' ? 'hard' : priority === 'low' ? 'easy' : 'medium';
      const newTask = normalizeTask({
        id: `${dateStr}-${selectedModeId}-custom-${Date.now()}`,
        title,
        mode: selectedModeId,
        completed: false,
        dueDate: dateStr,
        difficulty,
        priority,
        recurrence: options?.recurrence ?? 'none',
        createdAt: new Date().toISOString(),
      });
      const next = [...all.map(normalizeTask), newTask];
      await setTasksForDate(dateStr, next);
      await load();
    },
    [selectedModeId, effectiveDateStr, load]
  );

  const removeTask = useCallback(
    async (task: Task) => {
      const bucket = task.sourceDate ?? effectiveDateStr;
      const all = (await getTasksForDate(bucket)) ?? [];
      const next = all.filter((t) => t.id !== task.id);
      await setTasksForDate(bucket, next);
      await load();
    },
    [effectiveDateStr, load]
  );

  const updateTaskMeta = useCallback(
    async (task: Task, updates: Partial<Pick<Task, 'priority' | 'recurrence'>>) => {
      const bucket = task.sourceDate ?? effectiveDateStr;
      const all = (await getTasksForDate(bucket)) ?? [];
      const next = all.map((t) => {
        if (t.id !== task.id) return normalizeTask(t);
        const priority = updates.priority ?? t.priority ?? 'medium';
        const difficulty =
          priority === 'high' ? 'hard' : priority === 'low' ? 'easy' : 'medium';
        return normalizeTask({
          ...t,
          ...updates,
          difficulty,
        });
      });
      await setTasksForDate(bucket, next);
      await load();
    },
    [effectiveDateStr, load]
  );

  const completed = tasks.filter((t) => t.completed).length;
  const total = tasks.length;
  const missed = total > 0 ? total - completed : 0;
  const overdueIncomplete = tasks.filter((t) => !t.completed && t.sourceDate != null).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const summary: TodayTasksSummary = {
    completed,
    total,
    missed,
    completionRate,
    overdueIncomplete,
  };

  return {
    tasks,
    summary,
    toggleTask,
    addTask,
    removeTask,
    updateTaskMeta,
    isLoading,
    refresh: load,
  };
}
