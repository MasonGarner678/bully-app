// In-app account deletion (App Store rule 5.1.1(v); ADR 0003 §6).
//
// The caller is identified ONLY from their Supabase JWT (Authorization header). A user id in
// the body is never read. The user is then deleted with the service role; every user-owned
// table references auth.users (directly or via profiles) with ON DELETE CASCADE, so their
// rows go with it (see supabase/migrations/20261206120000_phase3_accounts.sql).
// Anonymous users may delete themselves too.
//
// Deploy with JWT verification ON (the default):
//   supabase functions deploy delete-account
//
// Secrets:
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY - provided by Supabase
//
// TODO(apple-revocation): Sign in with Apple users must also have their Apple token revoked
// (Apple requirement for apps offering account deletion). Not implemented yet. Needs:
//   APPLE_TEAM_ID       - Apple developer team id
//   APPLE_KEY_ID        - id of a "Sign in with Apple" private key
//   APPLE_PRIVATE_KEY   - that .p8 key (PEM), used to sign the client-secret JWT (ES256,
//                         iss=team id, sub=client id, aud=https://appleid.apple.com, exp<=6 months)
//   APPLE_CLIENT_ID     - the app's bundle id (native) or Services ID
// Flow: POST https://appleid.apple.com/auth/revoke (form: client_id, client_secret=<JWT>,
// token=<refresh or access token>, token_type_hint=refresh_token). Supabase does not keep the
// user's Apple refresh token, so the app must send a fresh Apple authorization code (from
// re-authenticating with Apple right before deletion), which this function exchanges at
// https://appleid.apple.com/auth/token for a refresh token, then revokes. Revocation should be
// best-effort (log failures) and must not block deleting the Supabase user.
//
// TODO(revenuecat): consider deleting the RevenueCat subscriber (DELETE /v1/subscribers/{id})
// for data-deletion completeness. The revenuecat-webhook already skips deleted users (23503).

import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return json({ ok: false, error: 'unauthorized' }, 401);
  }

  // Resolve the caller from their own JWT (anon key + their Authorization header).
  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData?.user;
  if (userError || !user) {
    return json({ ok: false, error: 'unauthorized' }, 401);
  }

  const hasAppleIdentity = (user.identities ?? []).some((identity) => identity.provider === 'apple');
  if (hasAppleIdentity) {
    // TODO(apple-revocation): see header comment. Deletion proceeds without revocation for now.
    console.warn('delete-account: Apple token revocation not implemented yet', user.id);
  }

  // groups.owner_user_id cascades from auth.users, and everything in a group cascades from the
  // group: deleting an owner would delete OTHER members' posts, challenges and entries.
  // Refuse until ownership transfer exists (product decision pending).
  const { data: ownedGroups, error: groupsError } = await admin
    .from('groups')
    .select('id')
    .eq('owner_user_id', user.id);
  if (groupsError) {
    console.error('delete-account: group lookup failed', user.id, groupsError);
    return json({ ok: false, error: 'delete_failed' }, 500);
  }
  const ownedIds = (ownedGroups ?? []).map((g: { id: string }) => g.id);
  if (ownedIds.length > 0) {
    const { count, error: membersError } = await admin
      .from('group_members')
      .select('user_id', { count: 'exact', head: true })
      .in('group_id', ownedIds)
      .neq('user_id', user.id);
    if (membersError) {
      console.error('delete-account: member lookup failed', user.id, membersError);
      return json({ ok: false, error: 'delete_failed' }, 500);
    }
    if ((count ?? 0) > 0) {
      return json({ ok: false, error: 'owns_group_with_members' }, 409);
    }
  }

  // All user tables cascade from auth.users, so no explicit row deletes are needed.
  // shouldSoftDelete = false: hard delete, so the cascades run.
  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id, false);
  if (deleteError) {
    console.error('delete-account: deleteUser failed', user.id, deleteError);
    return json({ ok: false, error: 'delete_failed' }, 500);
  }

  return json({ ok: true });
});
