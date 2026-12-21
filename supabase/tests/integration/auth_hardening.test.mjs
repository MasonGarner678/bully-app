// Auth hardening against the real local GoTrue (migration 20261207130000):
//   H3  legacy password accounts (reproduced with synthetic users, then remediated),
//   M4  no password can be added to an account (hidden backdoor login),
//   M5  the before-user-created hook fails closed.
// LOCAL stack only (ports 553xx, project "bully"). Synthetic @test.local users.
// Legacy users are inserted with SQL through `docker exec` on Bully's own DB container,
// exactly as they could exist in a database from before the hook.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';

const require = createRequire(new URL('../../../mobile/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');

const API = process.env.BULLY_LOCAL_API ?? 'http://127.0.0.1:55321';
const DB_CONTAINER = 'supabase_db_bully';
const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

if (!/^http:\/\/(127\.0\.0\.1|localhost):55321$/.test(API)) throw new Error('Refusing to run outside the local Bully stack');

function newClient() {
  const m = new Map();
  const storage = {
    getItem: async (k) => (m.has(k) ? m.get(k) : null),
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
  return createClient(API, ANON_KEY, {
    auth: { storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const admin = createClient(API, SERVICE_KEY, { auth: { persistSession: false } });
const email = (tag) => `hard-${tag}-${crypto.randomBytes(4).toString('hex')}@test.local`;
const PASSWORD = 'attacker-pass-123';

/** Runs SQL as postgres in Bully's local DB container; returns trimmed stdout. */
function psql(sql) {
  return execFileSync(
    'docker',
    ['exec', '-i', DB_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { encoding: 'utf8' }
  ).trim();
}

/** A password account as it could exist from before the hook (password sign-up was open). */
function insertLegacyPasswordUser(addr, { confirmed }) {
  const id = crypto.randomUUID();
  psql(`
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
      reauthentication_token, phone_change, phone_change_token, created_at, updated_at, is_anonymous,
      raw_app_meta_data, raw_user_meta_data)
    values ('00000000-0000-0000-0000-000000000000', '${id}', 'authenticated', 'authenticated', '${addr}',
      extensions.crypt('${PASSWORD}', extensions.gen_salt('bf', 10)), ${confirmed ? 'now()' : 'null'},
      '', '', '', '', '', '', '', '', now(), now(), false,
      '{"provider":"email","providers":["email"]}', '{}');
    insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
    values ('${id}', '${id}', '{"sub":"${id}","email":"${addr}","email_verified":${confirmed}}', 'email', now(), now());
  `);
  return id;
}

/**
 * Runs SQL as supabase_auth_admin, the role GoTrue writes auth.* with, to exercise the triggers
 * exactly as GoTrue would hit them. Local stack only (default local password).
 */
function psqlAsAuthAdmin(sql) {
  return execFileSync(
    'docker',
    ['exec', '-i', '-e', 'PGPASSWORD=postgres', DB_CONTAINER, 'psql', '-h', '127.0.0.1', '-U', 'supabase_auth_admin',
     '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
  ).trim();
}

function psqlAsAuthAdminError(sql) {
  try {
    psqlAsAuthAdmin(sql);
    return null;
  } catch (error) {
    return `${error.stderr ?? ''}${error.message ?? ''}`;
  }
}

function storedPassword(userId) {
  return psql(`select coalesce(encrypted_password, '') from auth.users where id = '${userId}'`);
}

async function refreshRaw(refresh_token) {
  const res = await fetch(`${API}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ refresh_token }),
  });
  return res.status;
}

async function createAdminUser(addr, extra = {}) {
  const { data, error } = await admin.auth.admin.createUser({
    email: addr,
    email_confirm: true,
    ...extra,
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

// ------------------------------------------------------------------ H3: legacy password accounts

test('H3: a legacy password account is usable (reproduced), then remediation locks the attacker out', async () => {
  const victim = email('legacy');
  const id = insertLegacyPasswordUser(victim, { confirmed: true });

  // Reproduce: whoever set that password can sign in and keeps a refresh token.
  const attacker = newClient();
  const before = await attacker.auth.signInWithPassword({ email: victim, password: PASSWORD });
  assert.ifError(before.error);
  assert.equal(before.data.user.id, id);
  const stolenRefresh = before.data.session.refresh_token;

  const result = JSON.parse(psql('select public.remediate_legacy_password_accounts()'));
  assert.ok(result.cleared_passwords >= 1, JSON.stringify(result));
  assert.equal(storedPassword(id), '');

  const again = await newClient().auth.signInWithPassword({ email: victim, password: PASSWORD });
  assert.ok(again.error, 'password still works after remediation');
  assert.notEqual(await refreshRaw(stolenRefresh), 200, 'session obtained with the password survived remediation');

  // The real owner signs in with an email code and gets the same account.
  const owner = await signInByLink(newClient(), victim);
  assert.equal(owner.user.id, id);
});

test('H3: an unconfirmed pre-registration of someone else’s email is removed, freeing the email', async () => {
  const victim = email('prereg');
  const id = insertLegacyPasswordUser(victim, { confirmed: false });

  psql('select public.remediate_legacy_password_accounts()');

  assert.equal(psql(`select count(*) from auth.users where id = '${id}'`), '0');
  // The real owner can now get an account with that email (no "email already exists").
  const owner = await createAdminUser(victim);
  assert.notEqual(owner.id, id);
});

// ------------------------------------------------------------------ M4: no password backdoor

test('M4: a signed-in permanent user cannot add a password', async () => {
  const addr = email('nopw');
  const user = await createAdminUser(addr);
  const c = newClient();
  await signInByLink(c, addr);

  const { error } = await c.auth.updateUser({ password: 'backdoor-pass-123' });
  assert.ok(error, 'updateUser({ password }) succeeded');
  assert.equal(storedPassword(user.id), '');
  const login = await newClient().auth.signInWithPassword({ email: addr, password: 'backdoor-pass-123' });
  assert.ok(login.error, 'backdoor password login works');
});

test('M4: an anonymous user cannot set a password', async () => {
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const { error } = await c.auth.updateUser({ password: 'backdoor-pass-123' });
  assert.ok(error, 'anonymous user set a password');
  assert.equal(storedPassword(data.user.id), '');
});

test('M4: passwords given to the Admin API are dropped or refused', async () => {
  const addr = email('adminpw');
  const user = await createAdminUser(addr, { password: 'admin-pass-123' });
  assert.equal(storedPassword(user.id), '', 'admin-supplied password stored');
  const login = await newClient().auth.signInWithPassword({ email: addr, password: 'admin-pass-123' });
  assert.ok(login.error);

  const { error } = await admin.auth.admin.updateUserById(user.id, { password: 'admin-pass-456' });
  assert.ok(error, 'admin password update succeeded');
  assert.equal(storedPassword(user.id), '');
});

// ------------------------------------------------------------------ hidden login via identity linking

const identityInsert = (userId, provider, sub) => `
  insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
  values ('${sub}', '${userId}', '{"sub":"${sub}"}', '${provider}', now(), now())`;

test('linking: Apple/Google cannot be added to an account that already has a sign-in method', async () => {
  const addr = email('link');
  const user = await createAdminUser(addr); // saved email account (has an email identity)
  for (const provider of ['apple', 'google']) {
    const err = psqlAsAuthAdminError(identityInsert(user.id, provider, `attacker-${provider}-${crypto.randomUUID()}`));
    assert.match(err ?? 'inserted', /identity_link_disabled/, `${provider} identity added to a saved account`);
  }
  assert.equal(psql(`select count(*) from auth.identities where user_id = '${user.id}' and provider in ('apple','google')`), '0');
});

test('linking: an anonymous user (no identities yet) can still upgrade with Apple/Google', async () => {
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const sub = `upgrade-apple-${crypto.randomUUID()}`;
  assert.equal(psqlAsAuthAdminError(identityInsert(data.user.id, 'apple', sub)), null);
  assert.equal(psql(`select count(*) from auth.identities where provider_id = '${sub}'`), '1');
});

test('triggers act on GoTrue’s role: setting a password as supabase_auth_admin is refused', async () => {
  const user = await createAdminUser(email('roletrig'));
  const err = psqlAsAuthAdminError(
    // Any non-empty value stands for a password hash (GoTrue's role can't call extensions.crypt).
    `update auth.users set encrypted_password = 'not-empty-hash' where id = '${user.id}'`
  );
  assert.match(err ?? 'updated', /password_login_disabled/);
  assert.equal(storedPassword(user.id), '');
});

// ------------------------------------------------------------------ M5: hook fails closed

test('M5: the Admin API (which the hook does not see) refuses callers without the service role', async () => {
  const anonAdmin = createClient(API, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await anonAdmin.auth.admin.createUser({ email: email('noadmin'), email_confirm: true });
  assert.ok(error, 'Admin API usable with the anon key');
  const c = newClient();
  const { data } = await c.auth.signInAnonymously();
  const res = await fetch(`${API}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, authorization: `Bearer ${data.session.access_token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email: email('noadmin2'), email_confirm: true }),
  });
  assert.equal(res.status, 403, 'Admin API usable with a user JWT');
});

test('M5: a client cannot pass as Apple/Google or anonymous through user_metadata', async () => {
  const addr = email('smuggle');
  const pw = await newClient().auth.signUp({
    email: addr,
    password: 'some-pass-123',
    options: { data: { provider: 'apple', is_anonymous: true } },
  });
  assert.equal(pw.error?.status, 403, 'password sign-up with spoofed user_metadata allowed');
  assert.match(pw.error.message, /Sign-up with email is not available/);
  const otp = await newClient().auth.signInWithOtp({
    email: addr,
    options: { shouldCreateUser: true, data: { provider: 'google', is_anonymous: true } },
  });
  assert.equal(otp.error?.status, 403, 'OTP sign-up with spoofed user_metadata allowed');
  assert.match(otp.error.message, /Sign-up with email is not available/);
  assert.equal(psql(`select count(*) from auth.users where email = '${addr}'`), '0');
});

test('M5: anonymous sign-in still works', async () => {
  const { data, error } = await newClient().auth.signInAnonymously();
  assert.ifError(error);
  assert.equal(data.user.is_anonymous, true);
});
