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
  newId,
} from '@/features/finance/types/finance';
import { logger } from '@/shared/services/logger';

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

/** Light demo data when storage is empty — easy to clear by deleting app data. */
function seedMockState(): FinanceState {
  const base = defaultState();
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const d0 = new Date(today);
  d0.setDate(d0.getDate() - 1);
  const d1 = new Date(today);
  d1.setDate(d1.getDate() - 3);

  base.budget.monthlyTotal = 2800;
  base.expenses = [
    {
      id: newId(),
      amount: 48.5,
      categoryId: 'food',
      description: 'Groceries',
      date: iso(today),
      tag: 'need',
      createdAt: new Date().toISOString(),
    },
    {
      id: newId(),
      amount: 62,
      categoryId: 'gas',
      date: iso(d0),
      tag: 'need',
      createdAt: new Date().toISOString(),
    },
    {
      id: newId(),
      amount: 29.99,
      categoryId: 'entertainment',
      description: 'Streaming',
      date: iso(d1),
      tag: 'want',
      createdAt: new Date().toISOString(),
    },
  ];
  base.income = [
    {
      id: newId(),
      amount: 1200,
      source: 'Paycheck',
      date: iso(d0),
      createdAt: new Date().toISOString(),
    },
  ];
  base.streak = { current: 2, longest: 5, lastActivityDate: iso(today) };
  base.subscriptions = [];
  return base;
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

export async function getFinanceState(): Promise<FinanceState> {
  try {
    const remote = await getFinanceStateRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.financeState, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('financeStorage.getFinanceState', error);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.financeState);
    if (raw == null) {
      const initial = seedMockState();
      await AsyncStorage.setItem(STORAGE_KEYS.financeState, JSON.stringify(initial));
      return initial;
    }
    return parseState(raw);
  }
}

export async function setFinanceState(state: FinanceState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.financeState, JSON.stringify(state));
  try {
    await setFinanceStateRemote(state);
  } catch (error) {
    logger.warn('financeStorage.setFinanceState', error);
    // cache remains available for offline fallback
  }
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
