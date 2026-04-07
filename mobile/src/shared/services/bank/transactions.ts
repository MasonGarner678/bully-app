import type { BankTransaction } from '@/shared/services/bank/types';

/**
 * Pull and normalize transactions from linked Plaid items (via your API).
 *
 * TODO: integrate Plaid — call your backend that wraps transactions/sync,
 *       pagination cursors, pending vs posted, and dedupe by transaction_id.
 *
 * TODO: auto categorize transactions — map Plaid personal_finance_category →
 *       app category ids; optional user overrides; Plus / rules engine later.
 */

export async function fetchBankTransactionsForUser(_userId: string): Promise<BankTransaction[]> {
  // TODO: integrate Plaid — replace with API client.
  return [];
}

export function normalizePlaidTransactionStub(_raw: unknown): BankTransaction | null {
  // TODO: integrate Plaid — map Plaid transaction JSON → BankTransaction.
  return null;
}
