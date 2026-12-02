/**
 * Bully Plus access service.
 * Backend entitlement is authoritative; AsyncStorage is cache/offline fallback only.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { postEdgeFunction } from '@/services/api/edgeClient';
import { trackEvent } from '@/shared/services/analytics';
import { getBackendEntitlementState } from '@/services/data/plusService';
import { logger } from '@/shared/services/logger';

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

type EntitlementApiResponse = {
  isPlus: boolean;
  plan?: PlusPlan;
  renewsAt?: string | null;
  stripeStatus?: 'active' | 'canceled' | 'past_due' | 'incomplete';
};

function parsePersisted(raw: string | null): PlusSubscriptionPersisted | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as PlusSubscriptionPersisted;
    return p && typeof p === 'object' ? p : null;
  } catch (error) {
    logger.debug('plusService.parsePersisted', error);
    return null;
  }
}

function toState(p: PlusSubscriptionPersisted | null): PlusSubscriptionState {
  if (!p) return { isPlus: false, plan: 'none', renewsAt: null };
  /** Local stub unlock — dev only; never treat as paid in production. */
  const stubUnlock = __DEV__ && p.stubActive === true;
  const active = p.stripeStatus === 'active' || stubUnlock;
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
  const localRaw = await AsyncStorage.getItem(STORAGE_KEYS.plusSubscriptionV1);
  const localState = toState(parsePersisted(localRaw));
  try {
    const backend = await getBackendEntitlementState();
    const backendPayload: PlusSubscriptionPersisted = {
      stripeStatus: backend.isPlus ? 'active' : 'canceled',
      plan: backend.plan,
      renewsAt: backend.renewsAt,
      stubActive: false,
    };
    await AsyncStorage.setItem(
      STORAGE_KEYS.plusEntitlementCacheV1,
      JSON.stringify(backendPayload)
    );
    await AsyncStorage.setItem(
      STORAGE_KEYS.plusSubscriptionV1,
      JSON.stringify(backendPayload)
    );
    await trackEvent('plus_entitlement_backend_ok', { isPlus: backend.isPlus });
    return toState(backendPayload);
  } catch (error) {
    logger.warn('plusService.checkSubscription.backend', error);
    // fall through to edge + cache fallback path
  }
  try {
    const remote = await postEdgeFunction<{ platform: 'mobile' }, EntitlementApiResponse>(
      'plus/subscription/status',
      { platform: 'mobile' }
    );
    const payload: PlusSubscriptionPersisted = {
      stripeStatus: remote.stripeStatus ?? (remote.isPlus ? 'active' : 'canceled'),
      plan:
        remote.plan === 'monthly' || remote.plan === 'yearly'
          ? remote.plan
          : remote.isPlus
            ? 'monthly'
            : 'none',
      renewsAt: remote.renewsAt ?? null,
      stubActive: false,
    };
    await AsyncStorage.setItem(STORAGE_KEYS.plusEntitlementCacheV1, JSON.stringify(payload));
    await AsyncStorage.setItem(STORAGE_KEYS.plusSubscriptionV1, JSON.stringify(payload));
    await trackEvent('plus_entitlement_remote_ok', { isPlus: payload.stripeStatus === 'active' });
    return toState(payload);
  } catch (error) {
    logger.warn('plusService.checkSubscription.edge', error);
    await trackEvent('plus_entitlement_remote_fallback');
    const cachedRaw = await AsyncStorage.getItem(STORAGE_KEYS.plusEntitlementCacheV1);
    const cachedState = toState(parsePersisted(cachedRaw));
    return cachedState.isPlus ? cachedState : localState;
  }
}

/**
 * Returns whether a Plus-gated feature should unlock for this user.
 */
export async function unlockFeature(_featureId: PlusFeatureId): Promise<boolean> {
  const s = await checkSubscription();
  return s.isPlus;
}

/** Prototype / dev helper for local purchase simulation. */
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
  await AsyncStorage.multiRemove([STORAGE_KEYS.plusSubscriptionV1, STORAGE_KEYS.plusEntitlementCacheV1]);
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
