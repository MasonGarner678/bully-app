/**
 * Bully Plus / Stripe — local-first stub.
 * Replace persistence with Stripe Customer + Subscription webhooks when backend ships.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';

export type PlusPlan = 'none' | 'monthly' | 'yearly';

export type PlusFeatureId =
  | 'ai_insults'
  | 'streak_protection'
  | 'deeper_analytics'
  | 'custom_goals'
  | 'unlimited_modes';

export type PlusSubscriptionState = {
  isPlus: boolean;
  plan: PlusPlan;
  renewsAt: string | null;
};

type PlusSubscriptionPersisted = {
  /** Stripe: subscription.status === 'active' */
  stripeStatus?: 'active' | 'canceled' | 'past_due' | 'incomplete';
  plan?: PlusPlan;
  renewsAt?: string | null;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  /** Dev / prototype unlock only — remove when Stripe checkout is live */
  stubActive?: boolean;
};

function parsePersisted(raw: string | null): PlusSubscriptionPersisted | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as PlusSubscriptionPersisted;
    return p && typeof p === 'object' ? p : null;
  } catch {
    return null;
  }
}

function toState(p: PlusSubscriptionPersisted | null): PlusSubscriptionState {
  if (!p) return { isPlus: false, plan: 'none', renewsAt: null };
  const active = p.stripeStatus === 'active' || p.stubActive === true;
  const resolvedPlan: PlusPlan =
    p.plan === 'monthly' || p.plan === 'yearly' ? p.plan : active ? 'monthly' : 'none';
  return {
    isPlus: active,
    plan: active ? resolvedPlan : 'none',
    renewsAt: typeof p.renewsAt === 'string' ? p.renewsAt : null,
  };
}

/**
 * Source of truth for Plus access. Later: fetch from your API + Stripe customer id on device.
 */
export async function checkSubscription(): Promise<PlusSubscriptionState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.plusSubscriptionV1);
  return toState(parsePersisted(raw));
}

/**
 * Returns whether a Plus-gated feature should unlock for this user.
 */
export async function unlockFeature(_featureId: PlusFeatureId): Promise<boolean> {
  const s = await checkSubscription();
  return s.isPlus;
}

/** Prototype / dev — simulates a successful purchase. Stripe flow will replace this. */
export async function activatePlusStub(plan: 'monthly' | 'yearly'): Promise<void> {
  const renew = new Date();
  renew.setMonth(renew.getMonth() + (plan === 'yearly' ? 12 : 1));
  const payload: PlusSubscriptionPersisted = {
    stubActive: true,
    plan,
    renewsAt: renew.toISOString(),
    stripeStatus: 'active',
  };
  await AsyncStorage.setItem(STORAGE_KEYS.plusSubscriptionV1, JSON.stringify(payload));
}

/** Clear Plus (e.g. sign out or subscription canceled). */
export async function deactivatePlus(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.plusSubscriptionV1);
}

export const PLUS_FEATURE_COPY: { id: PlusFeatureId; title: string; subtitle: string }[] = [
  {
    id: 'ai_insults',
    title: 'AI-generated insults',
    subtitle: 'Roasts that adapt to your misses — sharper every time.',
  },
  {
    id: 'streak_protection',
    title: 'Streak protection',
    subtitle: 'Freeze or recover a day before you lose the run.',
  },
  {
    id: 'deeper_analytics',
    title: 'Deeper analytics',
    subtitle: 'Trends, weak days, and where you actually slip.',
  },
  {
    id: 'custom_goals',
    title: 'Custom goals',
    subtitle: 'Targets that match your real life, not a template.',
  },
  {
    id: 'unlimited_modes',
    title: 'Unlimited modes',
    subtitle: 'All focus lanes unlocked — discipline, confidence, everything.',
  },
];
