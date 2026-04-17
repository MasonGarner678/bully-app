/**
 * Reusable grocery / household staples for quick-add (not commerce — names only).
 * TODO: PLUS FEATURE - smart staple suggestions from history
 */

import type { ShoppingListCategory, ShoppingNeedKind, ShoppingPriority } from '@/features/finance/types/shoppingList';

export type ShoppingStaplePreset = {
  name: string;
  category: ShoppingListCategory;
  defaultUnitPrice: number;
  needKind: ShoppingNeedKind;
  priority: ShoppingPriority;
};

export const SHOPPING_STAPLES: ShoppingStaplePreset[] = [
  { name: 'Milk', category: 'groceries', defaultUnitPrice: 4.5, needKind: 'need', priority: 'high' },
  { name: 'Eggs', category: 'groceries', defaultUnitPrice: 5, needKind: 'need', priority: 'high' },
  { name: 'Bread', category: 'groceries', defaultUnitPrice: 4, needKind: 'need', priority: 'medium' },
  { name: 'Bananas', category: 'groceries', defaultUnitPrice: 2, needKind: 'need', priority: 'low' },
  { name: 'Rice', category: 'groceries', defaultUnitPrice: 8, needKind: 'need', priority: 'medium' },
  { name: 'Oats', category: 'groceries', defaultUnitPrice: 6, needKind: 'need', priority: 'medium' },
  { name: 'Chicken', category: 'groceries', defaultUnitPrice: 12, needKind: 'need', priority: 'high' },
  { name: 'Ground beef', category: 'groceries', defaultUnitPrice: 9, needKind: 'need', priority: 'medium' },
  { name: 'Onions', category: 'groceries', defaultUnitPrice: 2, needKind: 'need', priority: 'low' },
  { name: 'Potatoes', category: 'groceries', defaultUnitPrice: 4, needKind: 'need', priority: 'low' },
  { name: 'Paper towels', category: 'household', defaultUnitPrice: 14, needKind: 'need', priority: 'medium' },
  { name: 'Toilet paper', category: 'household', defaultUnitPrice: 18, needKind: 'need', priority: 'high' },
  { name: 'Dish soap', category: 'household', defaultUnitPrice: 5, needKind: 'need', priority: 'medium' },
  { name: 'Laundry detergent', category: 'household', defaultUnitPrice: 12, needKind: 'need', priority: 'medium' },
  { name: 'Toothpaste', category: 'personal_care', defaultUnitPrice: 5, needKind: 'need', priority: 'medium' },
  { name: 'Shampoo', category: 'personal_care', defaultUnitPrice: 8, needKind: 'need', priority: 'low' },
  { name: 'Notebooks', category: 'school_work', defaultUnitPrice: 4, needKind: 'need', priority: 'medium' },
];
