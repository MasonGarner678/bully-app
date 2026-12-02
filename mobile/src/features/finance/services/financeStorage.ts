/**
 * Local persistence for Finance Mode. Single JSON blob — easy to swap for Supabase later.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { getFinanceStateRemote, setFinanceStateRemote } from '@/services/data/financeService';
import {
  type ExpenseEntry,
  type FinanceState,
  type FinanceStreakState,
  type IncomeEntry,
  type SubscriptionEntry,
  BUILTIN_FINANCE_CATEGORIES,
} from '@/features/finance/types/finance';
import { clearDirty, flushIfDirty, isRemoteReady, markDirty } from '@/services/sync/remoteReady';
import { logger } from '@/shared/services/logger';

const SYNC_MODULE = 'financeStorage';

const EMPTY_STREAK: FinanceStreakState = {
  current: 0,
  longest: 0,
  lastActivityDate: null,
};

function defaultState(): FinanceState {
  return {
    budget: { monthlyTotal: 3000, categoryCaps: {} },
    expenses: [],
    income: [],
    customCategories: [],
    subscriptions: [],
    streak: { ...EMPTY_STREAK },
    miniStreaks: {
      tracking: { kind: 'tracking', current: 0, longest: 0, lastDate: null },
      saving: { kind: 'saving', current: 0, longest: 0, lastDate: null },
      no_overspend: { kind: 'no_overspend', current: 0, longest: 0, lastDate: null },
    },
  };
}

function parseState(raw: string): FinanceState {
  try {
    const p = JSON.parse(raw) as Partial<FinanceState>;
    const merged = defaultState();
    if (p.budget && typeof p.budget.monthlyTotal === 'number') {
      merged.budget = {
        monthlyTotal: p.budget.monthlyTotal,
        categoryCaps:
          p.budget.categoryCaps && typeof p.budget.categoryCaps === 'object'
            ? p.budget.categoryCaps
            : {},
      };
    }
    if (Array.isArray(p.expenses)) merged.expenses = p.expenses.filter(isValidExpense);
    if (Array.isArray(p.income)) merged.income = p.income.filter(isValidIncome);
    if (Array.isArray(p.customCategories)) merged.customCategories = p.customCategories.filter(isValidCat);
    if (Array.isArray(p.subscriptions)) merged.subscriptions = p.subscriptions.filter(isValidSubscription);
    if (p.streak) {
      merged.streak = {
        current: typeof p.streak.current === 'number' ? p.streak.current : 0,
        longest: typeof p.streak.longest === 'number' ? p.streak.longest : 0,
        lastActivityDate: p.streak.lastActivityDate ?? null,
      };
    }
    if (p.miniStreaks && typeof p.miniStreaks === 'object') merged.miniStreaks = p.miniStreaks;
    return merged;
  } catch (error) {
    logger.debug('financeStorage.parseState', error);
    return defaultState();
  }
}

function isValidExpense(e: unknown): e is ExpenseEntry {
  if (!e || typeof e !== 'object') return false;
  const x = e as ExpenseEntry;
  return typeof x.id === 'string' && typeof x.amount === 'number' && typeof x.categoryId === 'string' && typeof x.date === 'string';
}

function isValidIncome(e: unknown): e is IncomeEntry {
  if (!e || typeof e !== 'object') return false;
  const x = e as IncomeEntry;
  return typeof x.id === 'string' && typeof x.amount === 'number' && typeof x.source === 'string' && typeof x.date === 'string';
}

function isValidCat(c: unknown): c is { id: string; name: string; isCustom?: boolean } {
  if (!c || typeof c !== 'object') return false;
  const x = c as { id: string; name: string };
  return typeof x.id === 'string' && typeof x.name === 'string';
}

function isValidSubscription(s: unknown): s is SubscriptionEntry {
  if (!s || typeof s !== 'object') return false;
  const x = s as SubscriptionEntry;
  return (
    typeof x.id === 'string' &&
    typeof x.name === 'string' &&
    typeof x.monthlyAmount === 'number' &&
    typeof x.nextChargeDate === 'string' &&
    typeof x.createdAt === 'string'
  );
}

async function readLocalFinanceState(): Promise<FinanceState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.financeState);
  if (raw == null) {
    // First run: start empty (never demo data; it would be treated as the user's real data).
    const initial = defaultState();
    await AsyncStorage.setItem(STORAGE_KEYS.financeState, JSON.stringify(initial));
    return initial;
  }
  return parseState(raw);
}

export async function getFinanceState(): Promise<FinanceState> {
  if (!(await isRemoteReady())) return readLocalFinanceState();
  // Unsynced local changes: upload the full local state (even if it equals the defaults).
  const flushed = await flushIfDirty(SYNC_MODULE, async () =>
    setFinanceStateRemote(await readLocalFinanceState())
  );
  if (!flushed) return readLocalFinanceState();
  try {
    const remote = await getFinanceStateRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.financeState, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('financeStorage.getFinanceState', error);
    return readLocalFinanceState();
  }
}

export async function setFinanceState(state: FinanceState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.financeState, JSON.stringify(state));
  if (!(await isRemoteReady())) return;
  try {
    await setFinanceStateRemote(state);
    await clearDirty(SYNC_MODULE);
  } catch (error) {
    logger.warn('financeStorage.setFinanceState', error);
    await markDirty(SYNC_MODULE);
    // cache remains available for offline fallback
  }
}

/**
 * Older builds wrote demo entries (seedMockState) as a new user's data on first run.
 * Strip them before uploading, but only when the full demo set is still intact
 * (all four entries, created together), so real user entries are never touched.
 */
function withoutLegacyDemoEntries(state: FinanceState): FinanceState {
  const demoExpense = (e: ExpenseEntry) =>
    (e.amount === 48.5 && e.categoryId === 'food' && e.description === 'Groceries' && e.tag === 'need') ||
    (e.amount === 62 && e.categoryId === 'gas' && e.description === undefined && e.tag === 'need') ||
    (e.amount === 29.99 && e.categoryId === 'entertainment' && e.description === 'Streaming' && e.tag === 'want');
  const demoIncome = (i: IncomeEntry) => i.amount === 1200 && i.source === 'Paycheck';

  const expenses = state.expenses.filter(demoExpense);
  const income = state.income.filter(demoIncome);
  if (expenses.length !== 3 || income.length !== 1) return state;
  const times = [...expenses, ...income].map((x) => new Date(x.createdAt).getTime());
  if (times.some((t) => !Number.isFinite(t)) || Math.max(...times) - Math.min(...times) > 5000) {
    return state;
  }
  const demoIds = new Set([...expenses, ...income].map((x) => x.id));
  return {
    ...state,
    expenses: state.expenses.filter((e) => !demoIds.has(e.id)),
    income: state.income.filter((i) => !demoIds.has(i.id)),
  };
}

/** One-time upload of local finance state (see services/sync/initialSeed.ts). Throws on failure. */
export async function pushLocalToRemote(): Promise<void> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.financeState);
  if (raw == null) return;
  const state = withoutLegacyDemoEntries(parseState(raw));
  if (JSON.stringify(state) === JSON.stringify(defaultState())) return;
  await setFinanceStateRemote(state);
}

/** Advance streak if this is the first qualifying action today. */
export function applyStreakForActivity(prev: FinanceStreakState, todayStr: string): FinanceStreakState {
  if (prev.lastActivityDate === todayStr) return prev;

  if (!prev.lastActivityDate) {
    const current = 1;
    return {
      current,
      longest: Math.max(prev.longest, current),
      lastActivityDate: todayStr,
    };
  }

  const prevTime = new Date(prev.lastActivityDate + 'T12:00:00').getTime();
  const todayTime = new Date(todayStr + 'T12:00:00').getTime();
  const diffDays = Math.round((todayTime - prevTime) / 86400000);

  let current: number;
  if (diffDays <= 0) return prev;
  if (diffDays === 1) current = prev.current + 1;
  else current = 1;

  return {
    current,
    longest: Math.max(prev.longest, current),
    lastActivityDate: todayStr,
  };
}

export function allCategories(state: FinanceState) {
  const builtins = BUILTIN_FINANCE_CATEGORIES.map((c) => ({ ...c, isCustom: false as const }));
  const custom = state.customCategories.map((c) => ({ ...c, isCustom: true as const }));
  return [...builtins, ...custom];
}

export function categoryName(state: FinanceState, categoryId: string): string {
  const all = allCategories(state);
  return all.find((c) => c.id === categoryId)?.name ?? categoryId;
}
