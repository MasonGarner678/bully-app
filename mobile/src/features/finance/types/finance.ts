/**
 * Finance Mode domain types. Kept serializable for AsyncStorage → future Supabase sync.
 */

export type ExpenseTag = 'need' | 'want' | 'impulse';

export interface FinanceCategory {
  id: string;
  name: string;
  /** Built-in categories use isCustom: false; user-created use true. */
  isCustom?: boolean;
}

export type ExpenseSourceType = 'manual' | 'bank';

export interface ExpenseEntry {
  id: string;
  amount: number;
  categoryId: string;
  description?: string;
  /** YYYY-MM-DD */
  date: string;
  tag?: ExpenseTag | null;
  createdAt: string;
  /** manual = user entry; bank = synced pipeline */
  sourceType?: ExpenseSourceType;
  merchant?: string;
}

export interface IncomeEntry {
  id: string;
  amount: number;
  source: string;
  date: string;
  note?: string;
  createdAt: string;
}

/** Manual subscription tracker (no bank sync). */
export interface SubscriptionEntry {
  id: string;
  name: string;
  monthlyAmount: number;
  /** YYYY-MM-DD next expected charge */
  nextChargeDate: string;
  createdAt: string;
}

export interface FinanceStreakState {
  current: number;
  longest: number;
  /** Last calendar day (YYYY-MM-DD) the user earned a finance streak credit. */
  lastActivityDate: string | null;
}

/** Reserved for Phase 2+ mini-streaks (tracking / saving / no-overspend). */
export type FinanceMiniStreakKind = 'tracking' | 'saving' | 'no_overspend';

export interface FinanceMiniStreakPlaceholder {
  kind: FinanceMiniStreakKind;
  current: number;
  longest: number;
  lastDate: string | null;
}

export interface FinanceBudgetState {
  /** Total monthly budget in major currency units (e.g. dollars). */
  monthlyTotal: number;
  /** Optional per-category caps; keys are category ids. */
  categoryCaps: Record<string, number>;
}

export interface FinanceState {
  budget: FinanceBudgetState;
  expenses: ExpenseEntry[];
  income: IncomeEntry[];
  customCategories: FinanceCategory[];
  streak: FinanceStreakState;
  /** Manual recurring charges — lightweight, no automation. */
  subscriptions: SubscriptionEntry[];
  /** Future mini-streaks — not updated in Phase 1 UI. */
  miniStreaks?: Partial<Record<FinanceMiniStreakKind, FinanceMiniStreakPlaceholder>>;
}

export const BUILTIN_FINANCE_CATEGORIES: readonly FinanceCategory[] = [
  { id: 'uncategorized', name: 'Uncategorized' },
  { id: 'food', name: 'Food' },
  { id: 'gas', name: 'Gas' },
  { id: 'rent', name: 'Rent' },
  { id: 'bills', name: 'Bills' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'travel', name: 'Travel' },
  { id: 'savings', name: 'Savings' },
  { id: 'investing', name: 'Investing' },
  { id: 'other', name: 'Other' },
] as const;

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
