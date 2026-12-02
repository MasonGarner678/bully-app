import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { ShoppingListItem, ShoppingListCategory, ShoppingNeedKind, ShoppingPriority } from '@/features/finance/types/shoppingList';
import { logger } from '@/shared/services/logger';

const VALID_CATEGORIES = new Set<string>([
  'groceries',
  'household',
  'personal_care',
  'tech',
  'clothing',
  'school_work',
  'miscellaneous',
]);

function normalizeItem(raw: Record<string, unknown>): ShoppingListItem | null {
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  if (typeof raw.estimatedPrice !== 'number' || Number.isNaN(raw.estimatedPrice)) return null;
  if (typeof raw.category !== 'string' || !VALID_CATEGORIES.has(raw.category)) return null;
  if (raw.needKind !== 'need' && raw.needKind !== 'want') return null;
  if (raw.priority !== 'high' && raw.priority !== 'medium' && raw.priority !== 'low') return null;
  if (typeof raw.purchased !== 'boolean') return null;
  if (raw.note !== undefined && typeof raw.note !== 'string') return null;
  if (typeof raw.createdAt !== 'string' || typeof raw.updatedAt !== 'string') return null;

  let quantity = 1;
  if (raw.quantity !== undefined) {
    if (typeof raw.quantity !== 'number' || Number.isNaN(raw.quantity) || raw.quantity < 1) quantity = 1;
    else quantity = Math.floor(raw.quantity);
  }

  let favorite = false;
  if (raw.favorite === true) favorite = true;

  let storeLabel: string | undefined;
  if (typeof raw.storeLabel === 'string' && raw.storeLabel.trim()) storeLabel = raw.storeLabel.trim();

  let actualPrice: number | undefined;
  if (typeof raw.actualPrice === 'number' && !Number.isNaN(raw.actualPrice) && raw.actualPrice >= 0) {
    actualPrice = raw.actualPrice;
  }

  return {
    id: raw.id,
    name: raw.name,
    estimatedPrice: raw.estimatedPrice,
    quantity,
    category: raw.category as ShoppingListCategory,
    needKind: raw.needKind as ShoppingNeedKind,
    priority: raw.priority as ShoppingPriority,
    purchased: raw.purchased,
    favorite,
    storeLabel,
    actualPrice,
    note: raw.note !== undefined ? (raw.note as string) : undefined,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function loadShoppingList(): Promise<ShoppingListItem[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.shoppingList);
  if (raw == null) return [];
  try {
    const p = JSON.parse(raw) as unknown;
    if (!Array.isArray(p)) return [];
    const out: ShoppingListItem[] = [];
    for (const el of p) {
      if (!el || typeof el !== 'object') continue;
      const n = normalizeItem(el as Record<string, unknown>);
      if (n) out.push(n);
    }
    return out;
  } catch (error) {
    logger.debug('shoppingListStorage.loadShoppingList', error);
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
    quantity: number;
    category: ShoppingListCategory;
    needKind: ShoppingNeedKind;
    priority: ShoppingPriority;
    purchased: boolean;
    favorite?: boolean;
    storeLabel: string | undefined;
    actualPrice: number | undefined;
    note: string | undefined;
  }>
): ShoppingListItem {
  const now = new Date().toISOString();
  const nextQty =
    patch.quantity !== undefined
      ? Math.max(1, Math.floor(patch.quantity))
      : (item.quantity ?? 1);
  return {
    ...item,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : item.name,
    estimatedPrice:
      patch.estimatedPrice !== undefined ? Math.max(0, patch.estimatedPrice) : item.estimatedPrice,
    quantity: nextQty,
    favorite: patch.favorite !== undefined ? patch.favorite : (item.favorite ?? false),
    note: patch.note !== undefined ? (patch.note.trim() || undefined) : item.note,
    storeLabel:
      patch.storeLabel !== undefined ? (patch.storeLabel.trim() || undefined) : item.storeLabel,
    actualPrice:
      'actualPrice' in patch
        ? patch.actualPrice !== undefined && patch.actualPrice >= 0
          ? patch.actualPrice
          : undefined
        : item.actualPrice,
    updatedAt: now,
  };
}
