import { getSupabaseClient } from '@/services/supabase/client';
import { requireAuthenticatedUserId } from '@/services/data/userService';

export type BackendPlusPlan = 'none' | 'monthly' | 'yearly';

export interface BackendEntitlementState {
  isPlus: boolean;
  plan: BackendPlusPlan;
  renewsAt: string | null;
}

type EntitlementRow = {
  entitlement_key: string;
  active: boolean;
  expires_at: string | null;
};

type SubscriptionRow = {
  scope: 'finance' | 'plus';
  plan: BackendPlusPlan | null;
  status: string;
  current_period_end: string | null;
};

export async function getBackendEntitlementState(): Promise<BackendEntitlementState> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const [subRes, entRes] = await Promise.all([
    supabase
      .from('subscriptions')
      .select('plan,status,current_period_end')
      .eq('user_id', userId)
      .eq('scope', 'plus')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle<SubscriptionRow>(),
    supabase
      .from('entitlements')
      .select('entitlement_key,active,expires_at')
      .eq('user_id', userId)
      .eq('entitlement_key', 'plus')
      .maybeSingle<EntitlementRow>(),
  ]);

  if (subRes.error) throw subRes.error;
  if (entRes.error) throw entRes.error;

  const sub = subRes.data;
  const ent = entRes.data;
  // Both tables are written only by the server (revenuecat-webhook); clients have
  // select-only access (migration 20261202120000).
  const entitlementLive =
    ent?.active === true && (!ent.expires_at || new Date(ent.expires_at).getTime() > Date.now());
  const subscriptionLive =
    (sub?.status === 'active' || sub?.status === 'trialing') &&
    (!sub.current_period_end || new Date(sub.current_period_end).getTime() > Date.now());
  const isPlus = entitlementLive || subscriptionLive;

  return {
    isPlus,
    plan: sub?.plan === 'monthly' || sub?.plan === 'yearly' ? sub.plan : 'none',
    renewsAt: sub?.current_period_end ?? ent?.expires_at ?? null,
  };
}
