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
  /** Estimated price in major currency units (e.g. USD). */
  estimatedPrice: number;
  category: ShoppingListCategory;
  needKind: ShoppingNeedKind;
  priority: ShoppingPriority;
  purchased: boolean;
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
  category: ShoppingListCategory;
  needKind: ShoppingNeedKind;
  priority: ShoppingPriority;
  purchased?: boolean;
  note?: string;
}): ShoppingListItem {
  const now = new Date().toISOString();
  return {
    id: newId(),
    name: partial.name.trim(),
    estimatedPrice: Math.max(0, partial.estimatedPrice),
    category: partial.category,
    needKind: partial.needKind,
    priority: partial.priority,
    purchased: partial.purchased ?? false,
    note: partial.note?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };
}
