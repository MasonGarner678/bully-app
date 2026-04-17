import type { ShoppingListItem } from '@/features/finance/types/shoppingList';

/** Unit price × quantity (for open items). */
export function shoppingLineEstimate(item: ShoppingListItem): number {
  const q = item.quantity ?? 1;
  return Math.max(0, item.estimatedPrice) * Math.max(1, q);
}

/** Purchased line: prefer recorded actual total, else estimate. */
export function shoppingLinePurchasedAmount(item: ShoppingListItem): number {
  if (!item.purchased) return 0;
  if (item.actualPrice != null && !Number.isNaN(item.actualPrice)) {
    return Math.max(0, item.actualPrice);
  }
  return shoppingLineEstimate(item);
}
