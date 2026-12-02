/**
 * Bully Plus access.
 *
 * Who decides Plus (in order):
 *   1. RevenueCat customer info (store-verified), when purchases are configured.
 *   2. The server `entitlements` row, written only by the revenuecat-webhook edge
 *      function (clients have select-only RLS).
 *   3. The last value cached from 1 or 2, for offline display only.
 * The client never grants Plus to itself. The only local unlock is a dev-build stub,
 * and it is ignored outside __DEV__.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { trackEvent } from '@/shared/services/analytics';
import { getBackendEntitlementState } from '@/services/data/plusService';
import { getRcPlusState } from '@/features/plus/services/revenueCat';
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

type PlusCache = PlusSubscriptionState & {
  source: 'revenuecat' | 'server';
  checkedAt: string;
};

const NOT_PLUS: PlusSubscriptionState = { isPlus: false, plan: 'none', renewsAt: null };

function parseCache(raw: string | null): PlusCache | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<PlusCache>;
    if (typeof p?.isPlus !== 'boolean' || (p.source !== 'revenuecat' && p.source !== 'server')) {
      return null; // includes old Stripe-era/stub payloads: never trusted
    }
    return {
      isPlus: p.isPlus,
      plan: p.plan === 'monthly' || p.plan === 'yearly' ? p.plan : 'none',
      renewsAt: typeof p.renewsAt === 'string' ? p.renewsAt : null,
      source: p.source,
      checkedAt: typeof p.checkedAt === 'string' ? p.checkedAt : new Date(0).toISOString(),
    };
  } catch (error) {
    logger.debug('plusService.parseCache', error);
    return null;
  }
}

const OFFLINE_GRACE_MS = 72 * 60 * 60 * 1000;

function cacheIsCurrent(cache: PlusCache): boolean {
  // Offline grace: at most 72h since the last successful check (and never past renewal).
  // The cache lives in editable app storage, so it must not grant open-ended Plus.
  const checkedAt = new Date(cache.checkedAt).getTime();
  if (!Number.isFinite(checkedAt) || checkedAt > Date.now()) return false;
  let limit = checkedAt + OFFLINE_GRACE_MS;
  if (cache.renewsAt) {
    const renews = new Date(cache.renewsAt).getTime();
    if (Number.isFinite(renews)) limit = Math.min(limit, renews);
  }
  return Date.now() < limit;
}

async function saveCache(state: PlusSubscriptionState, source: PlusCache['source']): Promise<void> {
  const cache: PlusCache = { ...state, source, checkedAt: new Date().toISOString() };
  await AsyncStorage.setItem(STORAGE_KEYS.plusEntitlementCacheV1, JSON.stringify(cache));
}

async function devStubActive(): Promise<boolean> {
  if (!__DEV__) return false;
  return (await AsyncStorage.getItem(STORAGE_KEYS.plusSubscriptionV1)) === 'dev-stub';
}

export async function checkSubscription(): Promise<PlusSubscriptionState> {
  if (await devStubActive()) return { isPlus: true, plan: 'monthly', renewsAt: null };

  try {
    const rc = await getRcPlusState();
    if (rc) {
      await saveCache(rc, 'revenuecat');
      await trackEvent('plus_entitlement_revenuecat_ok', { isPlus: rc.isPlus });
      return rc;
    }
  } catch (error) {
    logger.warn('plusService.checkSubscription.revenuecat', error);
  }

  try {
    const backend = await getBackendEntitlementState();
    await saveCache(backend, 'server');
    await trackEvent('plus_entitlement_backend_ok', { isPlus: backend.isPlus });
    return backend;
  } catch (error) {
    logger.warn('plusService.checkSubscription.server', error);
  }

  await trackEvent('plus_entitlement_cache_fallback');
  const cache = parseCache(await AsyncStorage.getItem(STORAGE_KEYS.plusEntitlementCacheV1));
  if (cache?.isPlus && cacheIsCurrent(cache)) {
    return { isPlus: true, plan: cache.plan, renewsAt: cache.renewsAt };
  }
  return NOT_PLUS;
}

/** Whether a Plus-gated feature should unlock for this user. */
export async function unlockFeature(_featureId: PlusFeatureId): Promise<boolean> {
  return (await checkSubscription()).isPlus;
}

/** Dev builds only: unlock Plus locally to test gated UI. No effect in release builds. */
export async function activatePlusStub(): Promise<void> {
  if (!__DEV__) return;
  await AsyncStorage.setItem(STORAGE_KEYS.plusSubscriptionV1, 'dev-stub');
}

/** Clear cached Plus state (e.g. sign out). */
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
