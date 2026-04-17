import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';

export type ShoppingTripState = {
  /** User goal for this trip (optional). */
  targetTotal?: number;
  /** Total actually spent when known (optional). */
  actualTotal?: number;
};

function isNum(x: unknown): x is number {
  return typeof x === 'number' && !Number.isNaN(x);
}

export async function loadShoppingTrip(): Promise<ShoppingTripState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.shoppingTrip);
  if (raw == null) return {};
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    const out: ShoppingTripState = {};
    if (isNum(p.targetTotal) && p.targetTotal >= 0) out.targetTotal = p.targetTotal;
    if (isNum(p.actualTotal) && p.actualTotal >= 0) out.actualTotal = p.actualTotal;
    return out;
  } catch {
    return {};
  }
}

export async function saveShoppingTrip(state: ShoppingTripState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.shoppingTrip, JSON.stringify(state));
}
