import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { ShoppingListItem, ShoppingListCategory, ShoppingNeedKind, ShoppingPriority } from '@/features/finance/types/shoppingList';

const VALID_CATEGORIES = new Set<string>([
  'groceries',
  'household',
  'personal_care',
  'tech',
  'clothing',
  'school_work',
  'miscellaneous',
]);

function isValidItem(x: unknown): x is ShoppingListItem {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.name !== 'string') return false;
  if (typeof o.estimatedPrice !== 'number' || Number.isNaN(o.estimatedPrice)) return false;
  if (typeof o.category !== 'string' || !VALID_CATEGORIES.has(o.category)) return false;
  if (o.needKind !== 'need' && o.needKind !== 'want') return false;
  if (o.priority !== 'high' && o.priority !== 'medium' && o.priority !== 'low') return false;
  if (typeof o.purchased !== 'boolean') return false;
  if (o.note !== undefined && typeof o.note !== 'string') return false;
  if (typeof o.createdAt !== 'string' || typeof o.updatedAt !== 'string') return false;
  return true;
}

export async function loadShoppingList(): Promise<ShoppingListItem[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.shoppingList);
  if (raw == null) return [];
  try {
    const p = JSON.parse(raw) as unknown;
    if (!Array.isArray(p)) return [];
    return p.filter(isValidItem);
  } catch {
    return [];
  }
}

export async function saveShoppingList(items: ShoppingListItem[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.shoppingList, JSON.stringify(items));
}

export function patchShoppingItem(
  item: ShoppingListItem,
  patch: Partial<{
    name: string;
    estimatedPrice: number;
    category: ShoppingListCategory;
    needKind: ShoppingNeedKind;
    priority: ShoppingPriority;
    purchased: boolean;
    note: string | undefined;
  }>
): ShoppingListItem {
  const now = new Date().toISOString();
  return {
    ...item,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : item.name,
    estimatedPrice:
      patch.estimatedPrice !== undefined ? Math.max(0, patch.estimatedPrice) : item.estimatedPrice,
    note: patch.note !== undefined ? (patch.note.trim() || undefined) : item.note,
    updatedAt: now,
  };
}
