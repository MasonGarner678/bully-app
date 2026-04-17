import type { BankTransaction } from '@/shared/services/bank/types';
import { postEdgeFunction } from '@/services/api/edgeClient';
import { getBankIntegrationState, patchBankIntegrationState } from '@/shared/services/bank/bankStorage';
import { checkSubscription } from '@/features/plus/services/plusService';

/**
 * Pull and normalize transactions from linked Plaid items (via your API).
 */

type RawPlaidTransaction = {
  transaction_id?: string;
  amount?: number;
  date?: string;
  merchant_name?: string | null;
  name?: string;
  personal_finance_category?: {
    primary?: string;
    detailed?: string;
  } | null;
};

type SyncResponse = {
  transactions: RawPlaidTransaction[];
  nextCursor: string | null;
};

function normalizeCategory(input: RawPlaidTransaction): string {
  const detailed = input.personal_finance_category?.detailed?.toLowerCase() ?? '';
  const primary = input.personal_finance_category?.primary?.toLowerCase() ?? '';
  const source = `${detailed} ${primary} ${(input.name ?? '').toLowerCase()}`;
  if (source.includes('grocer') || source.includes('food')) return 'food';
  if (source.includes('gas') || source.includes('fuel')) return 'gas';
  if (source.includes('rent') || source.includes('mortgage')) return 'rent';
  if (source.includes('bill') || source.includes('utility')) return 'bills';
  if (source.includes('shop') || source.includes('retail')) return 'shopping';
  if (source.includes('entertain') || source.includes('stream')) return 'entertainment';
  if (source.includes('travel') || source.includes('airline') || source.includes('hotel')) return 'travel';
  if (source.includes('saving')) return 'savings';
  if (source.includes('invest')) return 'investing';
  return 'other';
}

export function normalizePlaidTransactionStub(raw: unknown): BankTransaction | null {
  const tx = raw as RawPlaidTransaction | null;
  if (!tx || typeof tx !== 'object') return null;
  if (!tx.transaction_id || typeof tx.amount !== 'number' || !tx.date) return null;
  return {
    id: tx.transaction_id,
    amount: -Math.abs(tx.amount),
    category: normalizeCategory(tx),
    date: tx.date,
    merchant: tx.merchant_name ?? tx.name ?? null,
  };
}

function applyOverrides(
  transactions: BankTransaction[],
  overrides: Record<string, string>
): BankTransaction[] {
  return transactions.map((tx) => ({ ...tx, category: overrides[tx.id] ?? tx.category }));
}

function dedupeTransactions(transactions: BankTransaction[]): BankTransaction[] {
  const map = new Map<string, BankTransaction>();
  for (const tx of transactions) map.set(tx.id, tx);
  return [...map.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Fetches transactions from backend sync endpoint, normalizes, applies override precedence,
 * and updates local integration state with cursor metadata.
 */
export async function fetchBankTransactionsForUser(userId: string): Promise<BankTransaction[]> {
  const prior = await getBankIntegrationState();
  const res = await postEdgeFunction<{ userId: string; cursor: string | null }, SyncResponse>('plaid/transactions/sync', {
    userId,
    cursor: prior.sync.cursor,
  });
  const normalized = res.transactions.map(normalizePlaidTransactionStub).filter((x): x is BankTransaction => !!x);
  const merged = dedupeTransactions([...prior.transactions, ...normalized]);
  const plus = await checkSubscription();
  // Free baseline gets deterministic category mapping; Plus can evolve into higher-quality logic later.
  const categorized = plus.isPlus ? merged : merged.map((tx) => ({ ...tx, category: tx.category || 'other' }));
  const withOverrides = applyOverrides(categorized, prior.categoryOverrides);
  await patchBankIntegrationState((prev) => ({
    ...prev,
    transactions: withOverrides,
    sync: {
      ...prev.sync,
      status: 'ok',
      cursor: res.nextCursor ?? prev.sync.cursor,
      lastSyncedAt: new Date().toISOString(),
      lastError: null,
    },
  }));
  return withOverrides;
}

export async function setTransactionCategoryOverride(transactionId: string, categoryId: string): Promise<void> {
  await patchBankIntegrationState((prev) => {
    const nextOverrides = { ...prev.categoryOverrides, [transactionId]: categoryId };
    return {
      ...prev,
      categoryOverrides: nextOverrides,
      transactions: applyOverrides(prev.transactions, nextOverrides),
    };
  });
}
