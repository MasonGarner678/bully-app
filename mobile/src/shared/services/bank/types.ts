/**
 * Normalized bank / Plaid transaction and integration shapes for Finance Mode.
 */

export interface BankTransaction {
  id: string;
  /** Negative for outflows, positive for inflows — align with Plaid + app conventions at integration time */
  amount: number;
  /** Display or app category id after rules / ML */
  category: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  merchant: string | null;
}

export type BankConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
export type BankSyncStatus = 'idle' | 'syncing' | 'ok' | 'error';

export interface BankConnectionState {
  status: BankConnectionStatus;
  isLinked: boolean;
  institutionName: string | null;
  lastLinkedAt: string | null;
  lastError: string | null;
}

export interface BankSyncState {
  status: BankSyncStatus;
  cursor: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export interface BankIntegrationState {
  connection: BankConnectionState;
  sync: BankSyncState;
  transactions: BankTransaction[];
  /** user-level category overrides keyed by transaction id */
  categoryOverrides: Record<string, string>;
}

export interface PlaidLinkTokenResponse {
  linkToken: string;
  expiration?: string | null;
}

export interface PlaidPublicTokenExchangeResponse {
  itemId?: string | null;
  institutionName?: string | null;
}
