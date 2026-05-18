/** TODO: Smarter pace model using income + recurring bills. */

export type BudgetPaceKey = 'under' | 'watch' | 'overspending';

export function budgetPaceFromPercent(percentUsed: number): { key: BudgetPaceKey; label: string } {
  if (percentUsed >= 100) return { key: 'overspending', label: 'Over budget' };
  if (percentUsed >= 75) return { key: 'watch', label: 'Watch pace' };
  return { key: 'under', label: 'Under control' };
}
