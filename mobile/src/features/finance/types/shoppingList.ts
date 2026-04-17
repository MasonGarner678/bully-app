/**
 * Shopping list for Finance mode — plan spend before checkout (local JSON; future sync-ready).
 */

import { newId } from '@/features/finance/types/finance';

export type ShoppingListCategory =
  | 'groceries'
  | 'household'
  | 'personal_care'
  | 'tech'
  | 'clothing'
  | 'school_work'
  | 'miscellaneous';

export type ShoppingNeedKind = 'need' | 'want';

export type ShoppingPriority = 'high' | 'medium' | 'low';

export interface ShoppingListItem {
  id: string;
  name: string;
  /** Unit estimated price in major currency units (e.g. USD). Line ≈ × quantity. */
  estimatedPrice: number;
  /** Defaults to 1. */
  quantity?: number;
  category: ShoppingListCategory;
  needKind: ShoppingNeedKind;
  priority: ShoppingPriority;
  purchased: boolean;
  /** Quick re-add from staples / library. */
  favorite?: boolean;
  /** Store or trip label for grouping (e.g. Costco, weekly groceries). */
  storeLabel?: string;
  /** When purchased: optional actual line total (receipt reality). */
  actualPrice?: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export const SHOPPING_CATEGORY_LABELS: Record<ShoppingListCategory, string> = {
  groceries: 'Groceries',
  household: 'Household',
  personal_care: 'Personal care',
  tech: 'Tech',
  clothing: 'Clothing',
  school_work: 'School / work',
  miscellaneous: 'Miscellaneous',
};

export const SHOPPING_CATEGORY_ORDER: ShoppingListCategory[] = [
  'groceries',
  'household',
  'personal_care',
  'tech',
  'clothing',
  'school_work',
  'miscellaneous',
];

export function newShoppingListItem(partial: {
  name: string;
  estimatedPrice: number;
  quantity?: number;
  category: ShoppingListCategory;
  needKind: ShoppingNeedKind;
  priority: ShoppingPriority;
  purchased?: boolean;
  favorite?: boolean;
  storeLabel?: string;
  actualPrice?: number;
  note?: string;
}): ShoppingListItem {
  const now = new Date().toISOString();
  const q = Math.max(1, Math.floor(partial.quantity ?? 1));
  return {
    id: newId(),
    name: partial.name.trim(),
    estimatedPrice: Math.max(0, partial.estimatedPrice),
    quantity: q,
    category: partial.category,
    needKind: partial.needKind,
    priority: partial.priority,
    purchased: partial.purchased ?? false,
    favorite: partial.favorite ?? false,
    storeLabel: partial.storeLabel?.trim() || undefined,
    actualPrice:
      partial.actualPrice !== undefined && !Number.isNaN(partial.actualPrice)
        ? Math.max(0, partial.actualPrice)
        : undefined,
    note: partial.note?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };
}
