/** Simple budget pace labels for the main budget card. */

export type BudgetPaceKey = 'on_track' | 'tight' | 'overspending';

export function budgetPaceFromPercent(percentUsed: number): { key: BudgetPaceKey; label: string } {
  const p = Math.min(100, Math.max(0, percentUsed));
  if (p >= 100) return { key: 'overspending', label: 'Overspending' };
  if (p >= 82) return { key: 'tight', label: 'Tight' };
  return { key: 'on_track', label: 'On track' };
}
