/**
 * Authoritative Plus / premium checks. Backend (Supabase) is source of truth.
 * Local cache is offline fallback only — never grant paid features from stub outside dev.
 */

import { getBackendEntitlementState, type BackendEntitlementState } from '@/services/data/plusService';

export type EntitlementSnapshot = BackendEntitlementState & {
  /** True when result came from Supabase successfully */
  source: 'backend' | 'cache' | 'unknown';
};

/**
 * Fetch current Plus entitlement from Supabase. Throws if unauthenticated or network error.
 */
export async function fetchPlusEntitlements(): Promise<BackendEntitlementState> {
  return getBackendEntitlementState();
}

/** Convenience: active Plus subscription or entitlement row. */
export async function isPlusUser(): Promise<boolean> {
  const e = await getBackendEntitlementState();
  return e.isPlus === true;
}
