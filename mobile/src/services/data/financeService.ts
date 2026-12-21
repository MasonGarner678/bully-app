import type {
  ExpenseEntry,
  ExpenseTag,
  FinanceCategory,
  FinanceMiniStreakPlaceholder,
  FinanceState,
  IncomeEntry,
  SubscriptionEntry,
} from '@/features/finance/types/finance';
import { BUILTIN_FINANCE_CATEGORIES } from '@/features/finance/types/finance';
import { getSupabaseClient } from '@/services/supabase/client';
import { getModeState, getStreak, requireAuthenticatedUserId, setModeState, upsertStreak } from '@/services/data/userService';

type FinanceTransactionRow = {
  id: string;
  user_id: string;
  direction: 'expense' | 'income';
  amount: number;
  category_id: string | null;
  description: string | null;
  occurred_at: string;
  expense_tag: ExpenseTag | null;
  source: 'manual' | 'bank';
  merchant: string | null;
  external_id: string | null;
  created_at: string;
};

type FinanceSubscriptionRow = {
  id: string;
  user_id: string;
  client_id: string | null;
  scope: 'finance' | 'plus';
  name: string;
  monthly_amount: number;
  next_charge_at: string;
  status: 'active' | 'paused' | 'canceled';
  created_at: string;
};

type FinanceCategoryRow = {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  kind: 'expense';
  is_custom: boolean;
  created_at: string;
};

type FinanceModePayload = {
  budget?: FinanceState['budget'];
  miniStreaks?: FinanceState['miniStreaks'];
};

const FINANCE_MODE = 'finance';

function emptyFinanceState(): FinanceState {
  return {
    budget: { monthlyTotal: 3000, categoryCaps: {} },
    expenses: [],
    income: [],
    customCategories: [],
    subscriptions: [],
    streak: { current: 0, longest: 0, lastActivityDate: null },
    miniStreaks: {
      tracking: { kind: 'tracking', current: 0, longest: 0, lastDate: null },
      saving: { kind: 'saving', current: 0, longest: 0, lastDate: null },
      no_overspend: { kind: 'no_overspend', current: 0, longest: 0, lastDate: null },
    },
  };
}

function toExpense(row: FinanceTransactionRow): ExpenseEntry {
  return {
    id: row.id,
    amount: row.amount,
    categoryId: row.category_id ?? 'uncategorized',
    description: row.description ?? undefined,
    date: row.occurred_at.slice(0, 10),
    tag: row.expense_tag,
    createdAt: row.created_at,
    sourceType: row.source === 'bank' ? 'bank' : 'manual',
    merchant: row.merchant ?? undefined,
  };
}

function toIncome(row: FinanceTransactionRow): IncomeEntry {
  return {
    id: row.id,
    amount: row.amount,
    source: row.description ?? row.merchant ?? 'Income',
    date: row.occurred_at.slice(0, 10),
    createdAt: row.created_at,
  };
}

function toCategory(row: FinanceCategoryRow): FinanceCategory {
  return { id: row.id, name: row.name, isCustom: row.is_custom };
}

function toSubscription(row: FinanceSubscriptionRow): SubscriptionEntry {
  return {
    // Local ids aren't UUIDs, so they're stored in client_id; the row id is server-generated.
    id: row.client_id ?? row.id,
    name: row.name,
    monthlyAmount: row.monthly_amount,
    nextChargeDate: row.next_charge_at.slice(0, 10),
    createdAt: row.created_at,
  };
}

export async function getFinanceStateRemote(): Promise<FinanceState> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const [modeState, txRes, catRes, subRes, streak] = await Promise.all([
    getModeState(FINANCE_MODE),
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('occurred_at', { ascending: false })
      .returns<FinanceTransactionRow[]>(),
    supabase
      .from('categories')
      .select('*')
      .eq('user_id', userId)
      .eq('is_custom', true)
      .returns<FinanceCategoryRow[]>(),
    supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('scope', 'finance')
      .order('created_at', { ascending: false })
      .returns<FinanceSubscriptionRow[]>(),
    getStreak(FINANCE_MODE),
  ]);

  if (txRes.error) throw txRes.error;
  if (catRes.error) throw catRes.error;
  if (subRes.error) throw subRes.error;

  const base = emptyFinanceState();
  const payload = (modeState?.data ?? {}) as FinanceModePayload;
  const rows = txRes.data ?? [];
  const expenses = rows.filter((row) => row.direction === 'expense').map(toExpense);
  const income = rows.filter((row) => row.direction === 'income').map(toIncome);

  return {
    budget: payload.budget ?? base.budget,
    expenses,
    income,
    customCategories: (catRes.data ?? []).map(toCategory),
    subscriptions: (subRes.data ?? []).map(toSubscription),
    streak: {
      current: streak.current,
      longest: streak.longest,
      lastActivityDate: streak.lastCompletedDate,
    },
    miniStreaks:
      (payload.miniStreaks as Partial<Record<'tracking' | 'saving' | 'no_overspend', FinanceMiniStreakPlaceholder>>) ??
      base.miniStreaks,
  };
}

/**
 * `expectedUserId`: the user this state belongs to (default: the current session's user). Every
 * write is bound to it: the RPC's p_expected_user and the user_id of the mode-state and streak
 * upserts, which RLS only accepts for the caller. So if the session switched to another account
 * after the caller fixed the user, the server refuses the whole write.
 */
export async function setFinanceStateRemote(state: FinanceState, expectedUserId?: string): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = expectedUserId ?? (await requireAuthenticatedUserId());

  await setModeState(
    FINANCE_MODE,
    { budget: state.budget, miniStreaks: state.miniStreaks ?? {} },
    userId
  );
  await upsertStreak(
    FINANCE_MODE,
    {
      current: state.streak.current,
      longest: state.streak.longest,
      lastCompletedDate: state.streak.lastActivityDate,
    },
    userId
  );

  // Bank-synced rows are server-owned (written only by the Plaid function, permanent accounts
  // only): never upload them, or they would come back as manual rows (ADR 0003 §3).
  const expenseRows: FinanceTransactionRow[] = state.expenses.filter((entry) => entry.sourceType !== 'bank').map((entry) => ({
    id: entry.id,
    user_id: userId,
    direction: 'expense',
    amount: entry.amount,
    category_id: entry.categoryId,
    description: entry.description ?? null,
    occurred_at: `${entry.date}T12:00:00.000Z`,
    expense_tag: entry.tag ?? null,
    source: 'manual',
    merchant: entry.merchant ?? null,
    external_id: null,
    created_at: entry.createdAt,
  }));

  const incomeRows: FinanceTransactionRow[] = state.income.map((entry) => ({
    id: entry.id,
    user_id: userId,
    direction: 'income',
    amount: entry.amount,
    category_id: null,
    description: entry.source,
    occurred_at: `${entry.date}T12:00:00.000Z`,
    expense_tag: null,
    source: 'manual',
    merchant: null,
    external_id: null,
    created_at: entry.createdAt,
  }));

  const categoryRows = state.customCategories.map((entry) => ({
    id: entry.id,
    name: entry.name,
    slug: entry.name.toLowerCase().replace(/\s+/g, '_'),
  }));

  const subscriptionRows = state.subscriptions.map((entry) => ({
    client_id: entry.id,
    name: entry.name,
    monthly_amount: entry.monthlyAmount,
    next_charge_at: `${entry.nextChargeDate}T12:00:00.000Z`,
    status: 'active',
    created_at: entry.createdAt,
  }));

  // One atomic server call (migration 20261207120000): upserts the current rows and removes
  // rows that no longer exist locally. p_expected_user makes the server refuse the call if the
  // session switched to another account after this payload was built (it would otherwise
  // replace that account's data); ids owned by another user fail with 'sync_id_conflict'.
  const { error } = await supabase.rpc('sync_finance_state', {
    p_expected_user: userId,
    // user_id is set server-side from auth.uid().
    p_transactions: [...expenseRows, ...incomeRows].map(({ user_id: _omit, ...row }) => row),
    p_categories: categoryRows,
    p_subscriptions: subscriptionRows,
  });
  if (error) throw error;
}

export async function listCategories(): Promise<FinanceCategory[]> {
  const remote = await getFinanceStateRemote();
  const builtins = BUILTIN_FINANCE_CATEGORIES.map((item) => ({ ...item, isCustom: false }));
  return [...builtins, ...remote.customCategories];
}

export async function listShoppingItems() {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('shopping_items')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listBankAccounts() {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('bank_accounts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
