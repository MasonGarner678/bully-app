/**
 * Normalized bank / Plaid transaction shape for Finance Mode (pre-integration).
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
