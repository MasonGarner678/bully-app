/**
 * Throttled upgrade prompts — streak break, 7-day win, frequent opens.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { checkSubscription } from '@/features/plus/services/plusService';

const FREQUENT_OPENS_THRESHOLD = 10;
const FREQUENT_PROMPT_COOLDOWN_HOURS = 96;

function weekKey(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

async function lastPromptAt(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.plusLastPromptAtV1);
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : null;
}

async function setLastPromptNow(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.plusLastPromptAtV1, new Date().toISOString());
}

async function hoursSinceLastPrompt(): Promise<number> {
  const last = await lastPromptAt();
  if (last == null) return 9999;
  return (Date.now() - last) / 3600000;
}

/** Call when app becomes active (foreground). */
export async function recordPlusAppForeground(): Promise<void> {
  const wk = weekKey();
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.plusAppOpenStateV1);
  let count = 1;
  if (raw) {
    try {
      const p = JSON.parse(raw) as { weekKey?: string; count?: number };
      if (p.weekKey === wk && typeof p.count === 'number') count = p.count + 1;
    } catch {
      /* ignore */
    }
  }
  await AsyncStorage.setItem(STORAGE_KEYS.plusAppOpenStateV1, JSON.stringify({ weekKey: wk, count }));
}

export async function shouldOfferFrequentOpenPrompt(): Promise<boolean> {
  if ((await checkSubscription()).isPlus) return false;
  if ((await hoursSinceLastPrompt()) < FREQUENT_PROMPT_COOLDOWN_HOURS) return false;
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.plusAppOpenStateV1);
  if (!raw) return false;
  try {
    const p = JSON.parse(raw) as { weekKey?: string; count?: number };
    if (p.weekKey !== weekKey()) return false;
    return typeof p.count === 'number' && p.count >= FREQUENT_OPENS_THRESHOLD;
  } catch {
    return false;
  }
}

/** One paywall per calendar day when a streak fold is detected. */
export async function tryConsumeStreakFoldPlusPrompt(todayStr: string): Promise<boolean> {
  if ((await checkSubscription()).isPlus) return false;
  const k = STORAGE_KEYS.plusStreakFoldPromptDayV1;
  const last = await AsyncStorage.getItem(k);
  if (last === todayStr) return false;
  await AsyncStorage.setItem(k, todayStr);
  return true;
}

export async function shouldOfferSevenDayPrompt(): Promise<boolean> {
  if ((await checkSubscription()).isPlus) return false;
  const v = await AsyncStorage.getItem(STORAGE_KEYS.plusSevenDayPromptedV1);
  return v !== 'true';
}

export async function markSevenDayPromptConsumed(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.plusSevenDayPromptedV1, 'true');
}

export async function markPlusPromptShown(): Promise<void> {
  await setLastPromptNow();
}
