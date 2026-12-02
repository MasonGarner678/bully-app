/**
 * Student deadlines: persist and query by date.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import {
  addDeadlineRemote,
  deleteDeadlineRemote,
  getDeadlinesRemote,
  updateDeadlineRemote,
} from '@/services/data/studentService';
import { logger } from '@/shared/services/logger';

export interface Deadline {
  id: string;
  title: string;
  dateStr: string; // YYYY-MM-DD
  note?: string;
}

export async function getDeadlines(): Promise<Deadline[]> {
  try {
    const remote = await getDeadlinesRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.deadlines, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('deadlineStorage.getDeadlines', error);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.deadlines);
    if (raw == null) return [];
    try {
      const parsed = JSON.parse(raw) as Deadline[];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      logger.debug('deadlineStorage.getDeadlines.parseCache', err);
      return [];
    }
  }
}

export async function setDeadlines(deadlines: Deadline[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.deadlines, JSON.stringify(deadlines));
}

export async function addDeadline(d: Omit<Deadline, 'id'>): Promise<Deadline> {
  const list = await getDeadlines();
  const localOne: Deadline = {
    ...d,
    id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  };
  const localNext = [...list, localOne].sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  await setDeadlines(localNext);
  try {
    const remote = await addDeadlineRemote(d);
    await setDeadlines([...list, remote].sort((a, b) => a.dateStr.localeCompare(b.dateStr)));
    return remote;
  } catch (error) {
    logger.warn('deadlineStorage.addDeadline', error);
    return localOne;
  }
}

export async function updateDeadline(id: string, updates: Partial<Omit<Deadline, 'id'>>): Promise<void> {
  const list = await getDeadlines();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return;
  list[idx] = { ...list[idx], ...updates };
  list.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  await setDeadlines(list);
  try {
    await updateDeadlineRemote(id, updates);
  } catch (error) {
    logger.warn('deadlineStorage.updateDeadline', error);
    // cached offline update only
  }
}

export async function deleteDeadline(id: string): Promise<void> {
  const list = await getDeadlines();
  const next = list.filter((x) => x.id !== id);
  await setDeadlines(next);
  try {
    await deleteDeadlineRemote(id);
  } catch (error) {
    logger.warn('deadlineStorage.deleteDeadline', error);
    // cached offline delete only
  }
}

export function getDeadlinesForDate(deadlines: Deadline[], dateStr: string): Deadline[] {
  return deadlines.filter((d) => d.dateStr === dateStr);
}

export function getUpcomingDeadlines(deadlines: Deadline[], fromDateStr: string): Deadline[] {
  return deadlines.filter((d) => d.dateStr >= fromDateStr).sort((a, b) => a.dateStr.localeCompare(b.dateStr));
}
