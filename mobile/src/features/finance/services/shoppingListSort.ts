import type { ShoppingListItem, ShoppingPriority } from '@/features/finance/types/shoppingList';
import { shoppingLineEstimate } from '@/features/finance/services/shoppingLineMath';

const PRIORITY_RANK: Record<ShoppingPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export type ShoppingListSortMode = 'priority' | 'name' | 'price' | 'category' | 'recent';

export function sortShoppingListItems(items: ShoppingListItem[], mode: ShoppingListSortMode): ShoppingListItem[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (mode === 'recent') {
      return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
    }
    if (mode === 'priority') {
      const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pr !== 0) return pr;
    }
    if (mode === 'name') {
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    }
    if (mode === 'price') {
      return shoppingLineEstimate(b) - shoppingLineEstimate(a);
    }
    if (mode === 'category') {
      const c = a.category.localeCompare(b.category);
      if (c !== 0) return c;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
  return copy;
}
