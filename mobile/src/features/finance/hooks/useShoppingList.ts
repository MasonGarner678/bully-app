import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { ShoppingListItem, ShoppingListCategory, ShoppingNeedKind, ShoppingPriority } from '@/features/finance/types/shoppingList';
import { newShoppingListItem } from '@/features/finance/types/shoppingList';
import type { ShoppingStaplePreset } from '@/features/finance/data/shoppingStaples';
import { loadShoppingList, saveShoppingList, patchShoppingItem } from '@/features/finance/services/shoppingListStorage';

export function useShoppingList() {
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const list = await loadShoppingList();
    setItems(list);
    return list;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      loadShoppingList().then((list) => {
        if (!cancelled) {
          setItems(list);
          setLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const persist = useCallback(async (next: ShoppingListItem[]) => {
    await saveShoppingList(next);
    setItems(next);
  }, []);

  const addItem = useCallback(
    async (input: {
      name: string;
      estimatedPrice: number;
      quantity?: number;
      category: ShoppingListCategory;
      needKind: ShoppingNeedKind;
      priority: ShoppingPriority;
      favorite?: boolean;
      storeLabel?: string;
      note?: string;
    }) => {
      const list = await loadShoppingList();
      const item = newShoppingListItem({ ...input, purchased: false });
      await persist([item, ...list]);
      return item;
    },
    [persist]
  );

  const updateItem = useCallback(
    async (id: string, patch: Parameters<typeof patchShoppingItem>[1]) => {
      const list = await loadShoppingList();
      const next = list.map((i) => (i.id === id ? patchShoppingItem(i, patch) : i));
      await persist(next);
    },
    [persist]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const list = await loadShoppingList();
      await persist(list.filter((i) => i.id !== id));
    },
    [persist]
  );

  const togglePurchased = useCallback(
    async (id: string) => {
      const list = await loadShoppingList();
      const item = list.find((i) => i.id === id);
      if (!item) return;
      const next = list.map((i) => (i.id === id ? patchShoppingItem(i, { purchased: !i.purchased }) : i));
      await persist(next);
    },
    [persist]
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      const list = await loadShoppingList();
      const item = list.find((i) => i.id === id);
      if (!item) return;
      const next = list.map((i) =>
        i.id === id ? patchShoppingItem(i, { favorite: !(i.favorite ?? false) }) : i
      );
      await persist(next);
    },
    [persist]
  );

  /** Duplicate every open item with fresh ids (reuse for a new trip). */
  const duplicateOpenItems = useCallback(async () => {
    const list = await loadShoppingList();
    const open = list.filter((i) => !i.purchased);
    if (open.length === 0) return 0;
    const dupes = open.map((i) =>
      newShoppingListItem({
        name: i.name,
        estimatedPrice: i.estimatedPrice,
        quantity: i.quantity ?? 1,
        category: i.category,
        needKind: i.needKind,
        priority: i.priority,
        favorite: i.favorite,
        storeLabel: i.storeLabel,
        note: i.note,
      })
    );
    await persist([...dupes, ...list]);
    return dupes.length;
  }, [persist]);

  const addStaplePreset = useCallback(
    async (preset: ShoppingStaplePreset) => {
      return addItem({
        name: preset.name,
        estimatedPrice: preset.defaultUnitPrice,
        category: preset.category,
        needKind: preset.needKind,
        priority: preset.priority,
        quantity: 1,
      });
    },
    [addItem]
  );

  return {
    items,
    loading,
    refresh,
    addItem,
    updateItem,
    deleteItem,
    togglePurchased,
    toggleFavorite,
    duplicateOpenItems,
    addStaplePreset,
  };
}
