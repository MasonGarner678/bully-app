/**
 * Task persistence by date. Designed so the same interface can be backed by an API later.
 * Key format: tasks_YYYY-MM-DD for daily tasks.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task } from '@/data/mock';
import { MOCK_TASKS } from '@/data/mock';
import { STORAGE_KEYS } from '@/lib/storage';

function taskKey(dateStr: string): string {
  return `${STORAGE_KEYS.tasksPrefix}${dateStr}`;
}

export async function getTasksForDate(dateStr: string): Promise<Task[] | null> {
  const raw = await AsyncStorage.getItem(taskKey(dateStr));
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw) as Task[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function setTasksForDate(dateStr: string, tasks: Task[]): Promise<void> {
  await AsyncStorage.setItem(taskKey(dateStr), JSON.stringify(tasks));
}

/** Today's date in YYYY-MM-DD for storage key. */
export function getTodayDateStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

/** Default tasks for a given date (seed when no stored tasks). Based on MOCK_TASKS with date and ids set. */
export function getDefaultTasksForDate(dateStr: string): Task[] {
  const now = new Date().toISOString();
  return MOCK_TASKS.map((t, i) => ({
    ...t,
    id: `${dateStr}-${i + 1}-${t.mode}`,
    dueDate: dateStr,
    createdAt: now,
  }));
}
