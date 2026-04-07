/**
 * Persist first-unlock timestamps only; eligibility is always recomputed from metrics.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';

export type AchievementUnlockMap = Record<string, string>;

export async function loadAchievementUnlockTimes(): Promise<AchievementUnlockMap> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.achievementsUnlockedAt);
  if (raw == null) return {};
  try {
    const p = JSON.parse(raw) as unknown;
    if (p && typeof p === 'object' && !Array.isArray(p)) {
      const out: AchievementUnlockMap = {};
      for (const [k, v] of Object.entries(p)) {
        if (typeof v === 'string') out[k] = v;
      }
      return out;
    }
  } catch {
    /* ignore */
  }
  return {};
}

export async function saveAchievementUnlockTimes(map: AchievementUnlockMap): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.achievementsUnlockedAt, JSON.stringify(map));
}

/**
 * For each id in `eligibleIds`, assign ISO timestamp if missing. Returns ids that received a new timestamp this call.
 */
export async function loadAchievementStreakSnapshot(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.achievementStreakSnapshot);
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export async function saveAchievementStreakSnapshot(current: number): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.achievementStreakSnapshot, String(current));
}

export async function mergeEligibleUnlocks(eligibleIds: Iterable<string>): Promise<string[]> {
  const prev = await loadAchievementUnlockTimes();
  const next = { ...prev };
  const newlyTimestamped: string[] = [];
  const now = new Date().toISOString();
  for (const id of eligibleIds) {
    if (!next[id]) {
      next[id] = now;
      newlyTimestamped.push(id);
    }
  }
  await saveAchievementUnlockTimes(next);
  return newlyTimestamped;
}
