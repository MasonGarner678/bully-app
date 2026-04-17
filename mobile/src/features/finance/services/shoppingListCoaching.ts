/**
 * Discipline copy for the shopping list — rule-based, expandable for Plus (AI) later.
 */

import type { ShoppingListItem } from '@/features/finance/types/shoppingList';
import { shoppingLineEstimate, shoppingLinePurchasedAmount } from '@/features/finance/services/shoppingLineMath';

export type ShoppingCoachTone = 'positive' | 'neutral' | 'caution' | 'sharp';

export type ShoppingCoachResult = {
  headline: string;
  detail?: string;
  tone: ShoppingCoachTone;
  /** True when wants materially outweigh needs (unpurchased). */
  wantsDominating: boolean;
};

export function shoppingListTotals(items: ShoppingListItem[]): {
  unpurchasedTotal: number;
  unpurchasedNeed: number;
  unpurchasedWant: number;
  purchasedTotal: number;
  openCount: number;
  purchasedCount: number;
} {
  let unpurchasedTotal = 0;
  let unpurchasedNeed = 0;
  let unpurchasedWant = 0;
  let purchasedTotal = 0;
  let openCount = 0;
  let purchasedCount = 0;
  for (const i of items) {
    if (i.purchased) {
      purchasedTotal += shoppingLinePurchasedAmount(i);
      purchasedCount += 1;
    } else {
      const line = shoppingLineEstimate(i);
      unpurchasedTotal += line;
      openCount += 1;
      if (i.needKind === 'need') unpurchasedNeed += line;
      else unpurchasedWant += line;
    }
  }
  return {
    unpurchasedTotal,
    unpurchasedNeed,
    unpurchasedWant,
    purchasedTotal,
    openCount,
    purchasedCount,
  };
}

/**
 * `monthlyBudget` and `spentMonth` from finance state for % context only.
 */
export function buildShoppingCoach(
  items: ShoppingListItem[],
  monthlyBudget: number,
  spentMonth: number
): ShoppingCoachResult {
  const t = shoppingListTotals(items);
  const wantsDominating =
    t.openCount >= 2 &&
    t.unpurchasedWant > 35 &&
    t.unpurchasedWant > t.unpurchasedNeed * 1.2;

  if (items.length === 0) {
    return {
      headline: 'Plan before you swipe.',
      detail: 'Add what you intend to buy — estimates are enough.',
      tone: 'neutral',
      wantsDominating: false,
    };
  }

  if (t.openCount === 0) {
    return {
      headline: 'List cleared for checkout.',
      detail: 'You decided upfront. That is the hard part.',
      tone: 'positive',
      wantsDominating: false,
    };
  }

  if (wantsDominating) {
    return {
      headline: 'This list is starting to look emotional.',
      detail: 'Needs are covered on paper — wants are stacking up.',
      tone: 'sharp',
      wantsDominating: true,
    };
  }

  if (t.unpurchasedWant > t.unpurchasedNeed && t.unpurchasedWant > 50 && t.openCount >= 3) {
    return {
      headline: 'Wants are leading the cart.',
      detail: 'Re-check what has to happen this trip vs what can wait.',
      tone: 'caution',
      wantsDominating: true,
    };
  }

  if (t.unpurchasedNeed > t.unpurchasedWant * 1.5 && t.unpurchasedNeed > 40) {
    return {
      headline: 'Heavy on needs — disciplined plan.',
      detail: 'Still estimate honestly so checkout does not surprise you.',
      tone: 'positive',
      wantsDominating: false,
    };
  }

  if (monthlyBudget > 0) {
    const pct = (t.unpurchasedTotal / monthlyBudget) * 100;
    if (pct > 40) {
      return {
        headline: 'This plan is a big slice of the month.',
        detail: `Roughly ${Math.round(pct)}% of your monthly budget on one list — intentional?`,
        tone: 'caution',
        wantsDominating: false,
      };
    }
    if (pct <= 15 && t.openCount >= 2) {
      return {
        headline: 'You planned it first. That is already better.',
        detail: 'Small list, clear intent beats reactive spending.',
        tone: 'positive',
        wantsDominating: false,
      };
    }
  }

  const remaining = Math.max(0, monthlyBudget - spentMonth);
  if (monthlyBudget > 0 && t.unpurchasedTotal > remaining && spentMonth > 0) {
    return {
      headline: 'This list outruns what is left this month.',
      detail: 'Trim or stage purchases — budget math does not care about intent.',
      tone: 'sharp',
      wantsDominating: false,
    };
  }

  return {
    headline: 'Shopping with a plan beats shopping with a mood.',
    detail: 'Toggle need vs want before you are in the aisle.',
    tone: 'neutral',
    wantsDominating: false,
  };
}

export function budgetContextLines(
  unpurchasedTotal: number,
  monthlyBudget: number,
  spentMonth: number
): { pctOfMonth: number | null; afterListRemaining: number | null } {
  if (monthlyBudget <= 0) {
    return { pctOfMonth: null, afterListRemaining: null };
  }
  const pct = (unpurchasedTotal / monthlyBudget) * 100;
  const remaining = Math.max(0, monthlyBudget - spentMonth);
  const afterListRemaining = remaining - unpurchasedTotal;
  return { pctOfMonth: pct, afterListRemaining };
}
