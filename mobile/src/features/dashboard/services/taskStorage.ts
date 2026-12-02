/**
 * Task persistence by date. Designed so the same interface can be backed by an API later.
 * Key format: tasks_YYYY-MM-DD for daily tasks. Tasks are stored per date; each task has a mode.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task, TaskPriority, TaskRecurrence } from '@/shared/data/mock';
import { notifyAchievementProgressChanged } from '@/features/streaks/services/achievementEvents';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { ModeId } from '@/shared/data/modes';
import { getModeById } from '@/shared/data/modes';
import { addDaysToDateStr } from '@/features/dashboard/services/taskDateUtils';
import { logger } from '@/shared/services/logger';

function taskKey(dateStr: string): string {
  return `${STORAGE_KEYS.tasksPrefix}${dateStr}`;
}

function priorityFromDifficulty(d: Task['difficulty']): TaskPriority {
  if (d === 'hard') return 'high';
  if (d === 'easy') return 'low';
  return 'medium';
}

export function normalizeTask(t: Task): Task {
  const { sourceDate: _s, ...rest } = t;
  const priority = rest.priority ?? priorityFromDifficulty(rest.difficulty);
  const recurrence: TaskRecurrence = rest.recurrence ?? 'none';
  return { ...rest, priority, recurrence };
}

function stripVolatileFields(t: Task): Task {
  const { sourceDate: _x, ...rest } = t;
  return rest;
}

export async function getTasksForDate(dateStr: string): Promise<Task[] | null> {
  const raw = await AsyncStorage.getItem(taskKey(dateStr));
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw) as Task[];
    if (!Array.isArray(parsed)) return null;
    return parsed.map((x) => normalizeTask(x as Task));
  } catch (error) {
    logger.debug('taskStorage.getTasksForDate', error);
    return null;
  }
}

export async function setTasksForDate(dateStr: string, tasks: Task[]): Promise<void> {
  const cleaned = tasks.map((t) => stripVolatileFields(normalizeTask(t)));
  await AsyncStorage.setItem(taskKey(dateStr), JSON.stringify(cleaned));
  notifyAchievementProgressChanged();
}

/** Today's date in YYYY-MM-DD for storage key. */
export function getTodayDateStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

/** Default tasks for a given date and mode (seed when no tasks for that mode). */
export function getDefaultTasksForDate(dateStr: string, modeId: ModeId): Task[] {
  // Gym mode uses its own workout-plan-based checklist seeding.
  if (modeId === 'gym') {
    return [];
  }
  const mode = getModeById(modeId);
  const goals = mode?.sampleGoals ?? ['Complete task'];
  const now = new Date().toISOString();
  return goals.map((title, i) => ({
    id: `${dateStr}-${modeId}-${i + 1}-${Date.now()}`,
    title,
    mode: modeId,
    completed: false,
    dueDate: dateStr,
    difficulty: 'medium',
    priority: 'medium' as const,
    recurrence: 'none' as const,
    createdAt: now,
  }));
}

/** Move incomplete daily recurring tasks from past buckets into today's list (once per mode). */
export async function consolidateDailyRecurringToToday(modeId: ModeId, todayStr: string): Promise<void> {
  for (let i = 1; i <= 30; i++) {
    const d = addDaysToDateStr(todayStr, -i);
    const list = (await getTasksForDate(d)) ?? [];
    const movers = list.filter(
      (t) => t.mode === modeId && !t.completed && (t.recurrence ?? 'none') === 'daily'
    );
    if (movers.length === 0) continue;
    const rest = list.filter((t) => !movers.includes(t));
    await setTasksForDate(d, rest);
    const todayList = (await getTasksForDate(todayStr)) ?? [];
    const ids = new Set(todayList.map((t) => t.id));
    const additions = movers
      .filter((m) => !ids.has(m.id))
      .map((m) => normalizeTask({ ...m, dueDate: todayStr }));
    if (additions.length > 0) {
      await setTasksForDate(todayStr, [...todayList.map(normalizeTask), ...additions]);
    }
  }
}

/** Tasks from past dates still incomplete (excluding daily — those should be consolidated). */
export async function listOverdueTasksForMode(modeId: ModeId, todayStr: string): Promise<Task[]> {
  const byId = new Map<string, Task>();
  for (let i = 1; i <= 21; i++) {
    const d = addDaysToDateStr(todayStr, -i);
    const list = (await getTasksForDate(d)) ?? [];
    for (const t of list) {
      if (t.mode !== modeId || t.completed) continue;
      if (t.dueDate >= todayStr) continue;
      if ((t.recurrence ?? 'none') === 'daily') continue;
      const n = normalizeTask({ ...t, sourceDate: d });
      if (!byId.has(n.id)) byId.set(n.id, n);
    }
  }
  return Array.from(byId.values());
}

function priorityOrder(p: TaskPriority): number {
  if (p === 'high') return 0;
  if (p === 'medium') return 1;
  return 2;
}

export function sortTasksForDisplay(a: Task, b: Task): number {
  const aOver = a.sourceDate != null ? 0 : 1;
  const bOver = b.sourceDate != null ? 0 : 1;
  if (aOver !== bOver) return aOver - bOver;
  const pa = priorityOrder(a.priority ?? 'medium');
  const pb = priorityOrder(b.priority ?? 'medium');
  if (pa !== pb) return pa - pb;
  return a.title.localeCompare(b.title);
}
