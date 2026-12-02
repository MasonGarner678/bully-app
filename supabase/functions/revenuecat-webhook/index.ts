// RevenueCat -> Supabase entitlement sync.
//
// RevenueCat calls this on every subscription event. We don't trust the event body for
// state: we re-fetch the subscriber from RevenueCat's REST API and write the result, so
// out-of-order or replayed events can't grant Plus.
//
// Secrets (supabase secrets set ...):
//   REVENUECAT_WEBHOOK_AUTH   - the exact Authorization header value configured in RevenueCat
//   REVENUECAT_SECRET_API_KEY - RevenueCat secret API key (v1), server-side only
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY - provided by Supabase
//
// Deploy with JWT verification off (RevenueCat doesn't send a Supabase JWT):
//   supabase functions deploy revenuecat-webhook --no-verify-jwt

import { createClient } from 'jsr:@supabase/supabase-js@2';

const PLUS_ENTITLEMENT = 'plus';
const PLUS_SUBSCRIPTION_CLIENT_ID = 'revenuecat-plus';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
);

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < Math.max(ab.length, bb.length); i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

type RcEvent = {
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  transferred_from?: string[];
  transferred_to?: string[];
};

/** Supabase user ids referenced by the event (RevenueCat appUserID = Supabase user id). */
function userIdsFrom(event: RcEvent): string[] {
  const ids = [
    event.app_user_id,
    event.original_app_user_id,
    ...(event.aliases ?? []),
    ...(event.transferred_from ?? []),
    ...(event.transferred_to ?? []),
  ].filter((id): id is string => typeof id === 'string' && UUID_RE.test(id));
  return [...new Set(ids)];
}

type RcEntitlement = { expires_date: string | null; product_identifier: string };

async function fetchPlusEntitlement(userId: string): Promise<RcEntitlement | null> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${Deno.env.get('REVENUECAT_SECRET_API_KEY')}` },
  });
  if (!res.ok) throw new Error(`RevenueCat subscriber fetch failed: ${res.status}`);
  const body = await res.json();
  return (body?.subscriber?.entitlements?.[PLUS_ENTITLEMENT] as RcEntitlement | undefined) ?? null;
}

async function syncUser(userId: string): Promise<void> {
  const ent = await fetchPlusEntitlement(userId);
  const expiresAt = ent?.expires_date ?? null;
  const active = ent !== null && (expiresAt === null || new Date(expiresAt).getTime() > Date.now());
  const product = ent?.product_identifier?.toLowerCase() ?? '';
  const plan = !active ? null : product.includes('year') || product.includes('annual') ? 'yearly' : 'monthly';

  const { error: entError } = await supabase.from('entitlements').upsert(
    {
      user_id: userId,
      entitlement_key: PLUS_ENTITLEMENT,
      active,
      source: 'revenuecat',
      expires_at: expiresAt,
    },
    { onConflict: 'user_id,entitlement_key' },
  );
  if (entError) throw entError;

  const { error: subError } = await supabase.from('subscriptions').upsert(
    {
      user_id: userId,
      client_id: PLUS_SUBSCRIPTION_CLIENT_ID,
      scope: 'plus',
      provider: 'revenuecat',
      plan,
      status: active ? 'active' : 'expired',
      current_period_end: expiresAt,
    },
    { onConflict: 'user_id,client_id' },
  );
  if (subError) throw subError;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const expected = Deno.env.get('REVENUECAT_WEBHOOK_AUTH');
  const got = req.headers.get('Authorization') ?? '';
  if (!expected || !timingSafeEqual(got, expected)) {
    return new Response('Unauthorized', { status: 401 });
  }

  let event: RcEvent;
  try {
    event = ((await req.json()) as { event?: RcEvent }).event ?? {};
  } catch {
    return new Response('Bad request', { status: 400 });
  }

  if (event.type === 'TEST') return new Response('ok');

  const userIds = userIdsFrom(event);
  if (userIds.length === 0) {
    // Purchase made before the app logged in with a Supabase id: nothing to map.
    console.warn('revenuecat-webhook: no Supabase user id in event', event.type);
    return new Response('ignored');
  }

  try {
    for (const userId of userIds) {
      try {
        await syncUser(userId);
      } catch (error) {
        // 23503 = foreign key violation: the Supabase user was deleted. Retrying won't help.
        if ((error as { code?: string }).code === '23503') {
          console.warn('revenuecat-webhook: user no longer exists, skipping', userId);
          continue;
        }
        throw error;
      }
    }
  } catch (error) {
    console.error('revenuecat-webhook: sync failed', error);
    // Non-2xx makes RevenueCat retry later.
    return new Response('Sync failed', { status: 500 });
  }

  return new Response('ok');
});
