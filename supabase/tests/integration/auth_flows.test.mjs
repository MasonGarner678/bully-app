// Auth integration tests against the LOCAL Supabase stack only (ports 553xx, project "bully").
// Run from the repo root:  node --test supabase/tests/integration/
// Needs: `npx supabase@2 start` and `npx supabase@2 functions serve` for the delete-account tests.
// All accounts are synthetic (@test.local). Keys below are the public local-demo keys.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';

const require = createRequire(new URL('../../../mobile/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');

const API = process.env.BULLY_LOCAL_API ?? 'http://127.0.0.1:55321';
const MAILPIT = process.env.BULLY_LOCAL_MAILPIT ?? 'http://127.0.0.1:55324';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const JWT_SECRET = 'super-secret-jwt-token-with-at-least-32-characters-long';

if (!/127\.0\.0\.1|localhost/.test(API)) throw new Error('Refusing to run against a non-local API');

function memoryStorage() {
  const m = new Map();
  return {
    getItem: async (k) => (m.has(k) ? m.get(k) : null),
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
    _map: m,
  };
}

function newClient() {
  return createClient(API, ANON_KEY, {
    auth: { storage: memoryStorage(), persistSession: true, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const admin = createClient(API, SERVICE_KEY, { auth: { persistSession: false } });

const email = (tag) => `auth-${tag}-${crypto.randomBytes(4).toString('hex')}@test.local`;

function jwtClaims(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
}

function signJwt(payload) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc(payload)}`;
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

async function latestCode(to, { after = 0, tries = 20 } = {}) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const body = await res.json();
    const msg = (body.messages ?? []).find((m) => new Date(m.Created).getTime() >= after);
    if (msg) {
      const full = await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json();
      const code = (full.Text ?? '').match(/\b(\d{6})\b/);
      if (code) return code[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No code email for ${to}`);
}

async function createPermanentUser(addr) {
  const { data, error } = await admin.auth.admin.createUser({
    email: addr,
    email_confirm: true,
  });
  assert.ifError(error);
  return data.user;
}

async function signInByLink(client, addr) {
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: addr });
  assert.ifError(error);
  const res = await client.auth.verifyOtp({ type: 'email', token_hash: data.properties.hashed_token });
  assert.ifError(res.error);
  return res.data;
}

// ------------------------------------------------------------------ anonymous

test('anonymous sign-in creates an anonymous user with is_anonymous in the JWT', async () => {
  const c = newClient();
  const { data, error } = await c.auth.signInAnonymously();
  assert.ifError(error);
  assert.equal(data.user.is_anonymous, true);
  assert.equal(jwtClaims(data.session.access_token).is_anonymous, true);
  const { data: profile } = await c.from('profiles').select('id').eq('id', data.user.id).single();
  assert.equal(profile.id, data.user.id, 'profile row created by trigger');
});

test('anon key without a session cannot read user tables', async () => {
  const c = newClient();
  for (const table of ['profiles', 'transactions', 'bank_accounts', 'entitlements']) {
    const { data, error } = await c.from(table).select('*').limit(1);
    assert.ok(error || data.length === 0, `${table} readable by anon`);
  }
});

// ------------------------------------------------------------------ upgrade (same user id)

test('email upgrade via code keeps the same user id and data (real email flow)', async () => {
  const c = newClient();
  const { data: anon } = await c.auth.signInAnonymously();
  const uid = anon.user.id;
  // Own data before upgrade.
  const { error: rpcErr } = await c.rpc('sync_finance_state', {
    p_expected_user: uid,
    p_transactions: [{ id: `tx-${uid}`, direction: 'expense', amount: 9.99, occurred_at: new Date().toISOString() }],
    p_categories: [],
    p_subscriptions: [],
  });
  assert.ifError(rpcErr);

  const addr = email('upgrade');
  const sentAt = Date.now() - 1000;
  const { error: upErr } = await c.auth.updateUser({ email: addr });
  assert.ifError(upErr);
  const code = await latestCode(addr, { after: sentAt });
  const { data: verified, error: vErr } = await c.auth.verifyOtp({ email: addr, token: code, type: 'email_change' });
  assert.ifError(vErr);
  assert.equal(verified.user.id, uid, 'same user id after upgrade');
  assert.equal(verified.user.is_anonymous, false);
  assert.equal(jwtClaims(verified.session.access_token).is_anonymous, false);
  const { data: rows } = await c.from('transactions').select('id').eq('id', `tx-${uid}`);
  assert.equal(rows.length, 1, 'data kept after upgrade');
});

test('upgrading to an email that already has an account is refused (conflict)', async () => {
  const taken = email('taken');
  await createPermanentUser(taken);
  const c = newClient();
  await c.auth.signInAnonymously();
  const { error } = await c.auth.updateUser({ email: taken });
  assert.ok(error, 'expected an error');
  assert.equal(error.code, 'email_exists');
});

// ------------------------------------------------------------------ sign-in

test('email sign-in never creates an account (shouldCreateUser false)', async () => {
  const c = newClient();
  const { error } = await c.auth.signInWithOtp({ email: email('nobody'), options: { shouldCreateUser: false } });
  assert.ok(error, 'expected refusal for unknown email');
  assert.ok(['otp_disabled', 'signup_disabled', 'user_not_found'].includes(error.code), `code ${error.code}`);
});

test('wrong and reused codes are rejected', async () => {
  const addr = email('codes');
  await createPermanentUser(addr);
  const { data } = await admin.auth.admin.generateLink({ type: 'magiclink', email: addr });
  const c = newClient();
  const bad = await c.auth.verifyOtp({ email: addr, token: '000000', type: 'email' });
  assert.ok(bad.error, 'wrong code accepted');
  const ok = await c.auth.verifyOtp({ type: 'email', token_hash: data.properties.hashed_token });
  assert.ifError(ok.error);
  const again = await newClient().auth.verifyOtp({ type: 'email', token_hash: data.properties.hashed_token });
  assert.ok(again.error, 'code reused');
});

// ------------------------------------------------------------------ pre-account takeover

test('direct email sign-ups are refused by the before-user-created hook', async () => {
  const c = newClient();
  const pw = await c.auth.signUp({ email: email('pw'), password: 'some-pass-123' });
  // The hook's own refusal (403 + its message), not some other error such as a rate limit.
  assert.equal(pw.error?.status, 403, 'password sign-up allowed');
  assert.match(pw.error.message, /Sign-up with email is not available/);
  const otp = await c.auth.signInWithOtp({ email: email('otp'), options: { shouldCreateUser: true } });
  assert.equal(otp.error?.status, 403, 'email-code sign-up allowed');
  assert.match(otp.error.message, /Sign-up with email is not available/);
});

test('pre-account takeover: password sign-up of someone else’s email is refused and creates no user', async () => {
  // Previously this test returned early (passing) when sign-up was refused, so it never asserted
  // anything. The legacy-account half of the attack is covered in auth_hardening.test.mjs.
  const victim = email('victim');
  const { error: suErr } = await newClient().auth.signUp({ email: victim, password: 'attacker-pass-123' });
  assert.equal(suErr?.status, 403, 'password sign-up of an arbitrary email allowed');
  assert.match(suErr.message, /Sign-up with email is not available/);
  const takeover = await newClient().auth.signInWithPassword({ email: victim, password: 'attacker-pass-123' });
  assert.ok(takeover.error, 'attacker can sign in with the password');
  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: 'magiclink', email: victim });
  assert.ok(linkErr || !link?.user, 'a user exists for the victim email after the refused sign-up');
});

// ------------------------------------------------------------------ sessions

async function refreshRaw(refresh_token) {
  const res = await fetch(`${API}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ refresh_token }),
  });
  return { status: res.status, body: await res.json() };
}

test('refresh rotates tokens; an older (already rotated) refresh token is rejected', async () => {
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const a = data.session.refresh_token;
  const b = await refreshRaw(a);
  assert.equal(b.status, 200);
  assert.notEqual(b.body.refresh_token, a);
  assert.equal(b.body.user.id, data.user.id);
  const cTok = await refreshRaw(b.body.refresh_token);
  assert.equal(cTok.status, 200);
  // Supabase tolerates reuse of the immediate parent (lost responses) and anything within the
  // 10s reuse interval; a token two generations old after the interval must be refused.
  await new Promise((r) => setTimeout(r, 11000));
  const replay = await refreshRaw(a);
  assert.equal(replay.status, 400);
  assert.equal(replay.body.error_code ?? replay.body.code, 'refresh_token_already_used');
});

test('sign-out revokes the session: refresh fails and the access token is rejected by auth', async () => {
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const { access_token, refresh_token } = data.session;
  const { error } = await c.auth.signOut();
  assert.ifError(error);
  const r = await newClient().auth.refreshSession({ refresh_token });
  assert.ok(r.error, 'refresh after sign-out succeeded');
  const u = await newClient().auth.getUser(access_token);
  assert.ok(u.error, 'getUser with signed-out access token succeeded');
});

test('expired and forged access tokens are rejected by the data API', async () => {
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const claims = jwtClaims(data.session.access_token);
  const expired = signJwt({ ...claims, exp: Math.floor(Date.now() / 1000) - 60 });
  const res = await fetch(`${API}/rest/v1/profiles?select=id`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${expired}` },
  });
  assert.equal(res.status, 401, 'expired token accepted');
  const forged = data.session.access_token.slice(0, -4) + 'AAAA';
  const res2 = await fetch(`${API}/rest/v1/profiles?select=id`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${forged}` },
  });
  assert.equal(res2.status, 401, 'forged token accepted');
});

test('a client cannot flip is_anonymous by editing user metadata', async () => {
  const c = newClient();
  await c.auth.signInAnonymously();
  await c.auth.updateUser({ data: { is_anonymous: false } });
  const { data } = await c.auth.refreshSession();
  assert.equal(jwtClaims(data.session.access_token).is_anonymous, true);
});

// ------------------------------------------------------------------ account deletion

async function callDelete(token) {
  const res = await fetch(`${API}/functions/v1/delete-account`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

test('delete-account rejects missing and anon-key-only callers', async () => {
  assert.equal((await callDelete(null)).status, 401);
  assert.equal((await callDelete(ANON_KEY)).status, 401);
});

test('delete-account deletes only the caller and their rows', async () => {
  const victimClient = newClient();
  const { data: v } = await victimClient.auth.signInAnonymously();
  const caller = newClient();
  const { data: me } = await caller.auth.signInAnonymously();
  await caller.rpc('sync_finance_state', {
    p_expected_user: me.user.id,
    p_transactions: [{ id: `tx-del-${me.user.id}`, direction: 'expense', amount: 1, occurred_at: new Date().toISOString() }],
    p_categories: [{ id: `cat-del-${me.user.id}`, name: 'Del' }],
    p_subscriptions: [{ client_id: 'sub-1', name: 'S', monthly_amount: 1 }],
  });

  const res = await callDelete(me.session.access_token);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.ok, true);

  const { data: gone } = await admin.auth.admin.getUserById(me.user.id);
  assert.equal(gone?.user ?? null, null, 'caller still exists');
  const { data: stillThere } = await admin.auth.admin.getUserById(v.user.id);
  assert.equal(stillThere.user.id, v.user.id, 'other user deleted');
  for (const [table, col] of [['transactions', 'user_id'], ['categories', 'user_id'], ['subscriptions', 'user_id'], ['profiles', 'id']]) {
    const { count } = await admin.from(table).select('*', { count: 'exact', head: true }).eq(col, me.user.id);
    assert.equal(count, 0, `${table} rows left`);
  }
  // The deleted user's token no longer works.
  const again = await callDelete(me.session.access_token);
  assert.equal(again.status, 401);
});

test('delete-account refuses an owner of a group with other members', async () => {
  const owner = newClient();
  const { data: o } = await owner.auth.signInAnonymously();
  const member = newClient();
  const { data: m } = await member.auth.signInAnonymously();
  const { data: group, error } = await owner.from('groups').insert({ owner_user_id: o.user.id, name: 'Test group' }).select('id').single();
  assert.ifError(error);
  const { error: joinErr } = await member.from('group_members').insert({ group_id: group.id, user_id: m.user.id, role: 'member' });
  assert.ifError(joinErr);
  const res = await callDelete(o.session.access_token);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'owns_group_with_members');
  const { data: still } = await admin.auth.admin.getUserById(o.user.id);
  assert.equal(still.user.id, o.user.id);
});

// ------------------------------------------------------------------ bank gating end-to-end

test('anonymous users cannot see bank data; after upgrade they can see their own', async () => {
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const uid = data.user.id;
  await admin.from('bank_accounts').insert({ user_id: uid, provider: 'plaid', institution_name: 'Synthetic Bank', mask: '9999' });
  await admin.from('transactions').insert({ id: `bank-${uid}`, user_id: uid, direction: 'expense', amount: 42, source: 'bank', occurred_at: new Date().toISOString() });

  const anonBank = await c.from('bank_accounts').select('id');
  assert.equal(anonBank.data.length, 0, 'anonymous user saw bank account');
  const anonTx = await c.from('transactions').select('id').eq('source', 'bank');
  assert.equal(anonTx.data.length, 0, 'anonymous user saw bank transactions');
  const insertBank = await c.from('bank_accounts').insert({ user_id: uid, provider: 'plaid' });
  assert.ok(insertBank.error, 'anonymous user inserted a bank account');

  const addr = email('bankup');
  // Upgrade via admin (the real code flow is covered above); then refresh to get a permanent JWT.
  const { error: upErr } = await admin.auth.admin.updateUserById(uid, { email: addr, email_confirm: true });
  assert.ifError(upErr);
  const { data: refreshed } = await c.auth.refreshSession();
  assert.equal(jwtClaims(refreshed.session.access_token).is_anonymous, false);
  const permBank = await c.from('bank_accounts').select('id');
  assert.equal(permBank.data.length, 1, 'permanent user cannot see own bank account');
  const permInsert = await c.from('bank_accounts').insert({ user_id: uid, provider: 'plaid' });
  assert.ok(permInsert.error, 'client inserted a bank account (must be server-only)');
});

// ------------------------------------------------------------------ rate limits

test('email send rate limit blocks repeated code requests', async () => {
  const addr = email('rate');
  await createPermanentUser(addr);
  const c = newClient();
  const first = await c.auth.signInWithOtp({ email: addr, options: { shouldCreateUser: false } });
  const second = await c.auth.signInWithOtp({ email: addr, options: { shouldCreateUser: false } });
  assert.ok(first.error || second.error, 'two code emails to one address within 60s were both sent');
  const err = second.error ?? first.error;
  assert.ok(['over_email_send_rate_limit', 'over_request_rate_limit'].includes(err.code), `code ${err.code}`);
});
