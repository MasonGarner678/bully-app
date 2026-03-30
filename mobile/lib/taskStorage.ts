/**
 * Task persistence by date. Designed so the same interface can be backed by an API later.
 * Key format: tasks_YYYY-MM-DD for daily tasks. Tasks are stored per date; each task has a mode.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task } from '@/data/mock';
import { notifyAchievementProgressChanged } from '@/lib/achievementEvents';
import { STORAGE_KEYS } from '@/lib/storage';
import type { ModeId } from '@/data/modes';
import { getModeById } from '@/data/modes';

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
    createdAt: now,
  }));
}
