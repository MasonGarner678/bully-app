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
import { flushIfDirty, isRemoteReady, markDirty } from '@/services/sync/remoteReady';
import { logger } from '@/shared/services/logger';

// Single successful writes never clear the dirty flag; only a full reconcile
// (flushIfDirty -> syncLocalToRemote) does.
const SYNC_MODULE = 'deadlineStorage';

export interface Deadline {
  id: string;
  title: string;
  dateStr: string; // YYYY-MM-DD
  note?: string;
}

async function readLocalDeadlines(): Promise<Deadline[]> {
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

export async function getDeadlines(): Promise<Deadline[]> {
  if (!(await isRemoteReady())) return readLocalDeadlines();
  if (!(await flushIfDirty(SYNC_MODULE, () => syncLocalToRemote(true)))) return readLocalDeadlines();
  try {
    const remote = await getDeadlinesRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.deadlines, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('deadlineStorage.getDeadlines', error);
    return readLocalDeadlines();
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
  if (!(await isRemoteReady())) return localOne;
  try {
    const remote = await addDeadlineRemote(d);
    await setDeadlines([...list, remote].sort((a, b) => a.dateStr.localeCompare(b.dateStr)));
    return remote;
  } catch (error) {
    logger.warn('deadlineStorage.addDeadline', error);
    await markDirty(SYNC_MODULE);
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
  if (!(await isRemoteReady())) return;
  try {
    await updateDeadlineRemote(id, updates);
  } catch (error) {
    logger.warn('deadlineStorage.updateDeadline', error);
    await markDirty(SYNC_MODULE);
    // cached offline update only
  }
}

export async function deleteDeadline(id: string): Promise<void> {
  const list = await getDeadlines();
  const next = list.filter((x) => x.id !== id);
  await setDeadlines(next);
  if (!(await isRemoteReady())) return;
  try {
    await deleteDeadlineRemote(id);
  } catch (error) {
    logger.warn('deadlineStorage.deleteDeadline', error);
    await markDirty(SYNC_MODULE);
    // cached offline delete only
  }
}

function deadlineSignature(d: Omit<Deadline, 'id'>): string {
  return JSON.stringify([d.title, d.dateStr, d.note ?? null]);
}

/**
 * Make the server match local deadlines. Server rows matching a local deadline (same
 * title/date/note) are kept, so retries don't duplicate. With `deleteExtras`, server rows
 * with no local match are deleted (they were deleted or edited locally while unsynced).
 */
async function syncLocalToRemote(deleteExtras: boolean): Promise<void> {
  const local = await readLocalDeadlines();
  const remote = await getDeadlinesRemote();
  if (local.length === 0 && (!deleteExtras || remote.length === 0)) return;
  const unmatched = new Map<string, Deadline[]>();
  for (const r of remote) {
    const key = deadlineSignature(r);
    unmatched.set(key, [...(unmatched.get(key) ?? []), r]);
  }
  for (const d of local) {
    const bucket = unmatched.get(deadlineSignature(d));
    if (bucket && bucket.length > 0) {
      bucket.shift();
      continue;
    }
    await addDeadlineRemote({ title: d.title, dateStr: d.dateStr, note: d.note });
  }
  if (!deleteExtras) return;
  for (const bucket of unmatched.values()) {
    for (const r of bucket) await deleteDeadlineRemote(r.id);
  }
}

/**
 * One-time upload of local deadlines (see services/sync/initialSeed.ts). Throws on failure.
 * Inserts only (never deletes server rows); deadlines already on the server are skipped.
 */
export async function pushLocalToRemote(): Promise<void> {
  await syncLocalToRemote(false);
}

/**
 * Signing in to an existing account (see services/sync/initialSeed.ts). Writes local only;
 * throws if the fetch fails. Union by id (remote wins); a local-only deadline that matches a
 * remote one by title/date/note is treated as the same item, mirroring the seeder's matching,
 * so the following push doesn't insert a duplicate.
 */
export async function mergeRemoteIntoLocal(): Promise<void> {
  const remote = await getDeadlinesRemote();
  const local = await readLocalDeadlines();
  const remoteIds = new Set(remote.map((d) => d.id));
  const unmatched = new Map<string, number>();
  for (const r of remote) {
    const key = deadlineSignature(r);
    unmatched.set(key, (unmatched.get(key) ?? 0) + 1);
  }
  const localOnly = local.filter((d) => {
    if (remoteIds.has(d.id)) return false;
    const key = deadlineSignature(d);
    const count = unmatched.get(key) ?? 0;
    if (count === 0) return true;
    unmatched.set(key, count - 1);
    return false;
  });
  const merged = [...remote, ...localOnly].sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  await setDeadlines(merged);
}

export function getDeadlinesForDate(deadlines: Deadline[], dateStr: string): Deadline[] {
  return deadlines.filter((d) => d.dateStr === dateStr);
}

export function getUpcomingDeadlines(deadlines: Deadline[], fromDateStr: string): Deadline[] {
  return deadlines.filter((d) => d.dateStr >= fromDateStr).sort((a, b) => a.dateStr.localeCompare(b.dateStr));
}
