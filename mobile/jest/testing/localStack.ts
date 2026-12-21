/**
 * Test helpers for integration tests against the LOCAL Supabase stack ("bully", :55321).
 * Test-only: imported from __tests__ files via the `@test/` alias (jest.config.js), never from app code.
 *
 * Never point these at the "pluggedin" stack (:54321) or at a hosted project.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const LOCAL_SUPABASE_URL = 'http://127.0.0.1:55321';
export const LOCAL_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
// Public local-demo service-role key; only valid against the local stack.
const LOCAL_SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

type TestGlobals = typeof globalThis & {
  __bullySecureStore?: Map<string, string>;
  __bullySupabaseDisabled?: boolean;
  __bullyFetchHook?: (url: string) => Promise<void> | void;
};

const g = globalThis as TestGlobals;

// ------------------------------------------------------------------ device state

/** Fresh install: wipes AsyncStorage and SecureStore (the "disk"). */
export async function wipeDevice(): Promise<void> {
  await AsyncStorage.clear();
  g.__bullySecureStore?.clear();
}

/** Simulates a build without Supabase env (isSupabaseConfigured() === false after reload). */
export function setSupabaseDisabled(disabled: boolean): void {
  g.__bullySupabaseDisabled = disabled;
}

/** Called before every fetch; throw to fail the request, await to delay it. */
export function setFetchHook(hook: ((url: string) => Promise<void> | void) | null): void {
  g.__bullyFetchHook = hook ?? undefined;
}

/** Network error for every PostgREST call whose URL matches `pattern` (auth keeps working). */
export function failRest(pattern: RegExp = /\/rest\/v1\//): void {
  setFetchHook((url) => {
    if (url.includes('/rest/v1/') && pattern.test(url)) {
      throw new TypeError(`Network request failed (test: ${url})`);
    }
  });
}

/** Counts fetches whose URL matches `pattern` until the returned stop() is called. */
export function countRequests(pattern: RegExp): { count: () => number; stop: () => void } {
  let n = 0;
  setFetchHook((url) => {
    if (pattern.test(url)) n += 1;
  });
  return { count: () => n, stop: () => setFetchHook(null) };
}

// ------------------------------------------------------------------ app modules

/**
 * Simulates an app (re)launch: drops every module (and the in-memory caches in client.ts,
 * session.ts, remoteReady.ts, initialSeed.ts) and loads the real modules again. Storage
 * survives; call wipeDevice() first for a fresh install.
 */
export async function launchApp(): Promise<App> {
  jest.resetModules();
  const app = loadAppModules();
  launched.push(app);
  return app;
}

function loadAppModules() {
  /* eslint-disable @typescript-eslint/no-require-imports -- fresh module instances after resetModules */
  const client = require('@/services/supabase/client') as typeof import('@/services/supabase/client');
  const app = {
    client,
    session: require('@/services/auth/session') as typeof import('@/services/auth/session'),
    account: require('@/services/auth/accountUpgrade') as typeof import('@/services/auth/accountUpgrade'),
    remoteReady: require('@/services/sync/remoteReady') as typeof import('@/services/sync/remoteReady'),
    seed: require('@/services/sync/initialSeed') as typeof import('@/services/sync/initialSeed'),
    finance: require('@/features/finance/services/financeStorage') as typeof import('@/features/finance/services/financeStorage'),
    shopping: require('@/features/finance/services/shoppingListStorage') as typeof import('@/features/finance/services/shoppingListStorage'),
    gymOs: require('@/features/gym/services/gymOsStorage') as typeof import('@/features/gym/services/gymOsStorage'),
    gymProgress: require('@/features/gym/services/gymProgressStorage') as typeof import('@/features/gym/services/gymProgressStorage'),
    streak: require('@/features/streaks/services/streakStorage') as typeof import('@/features/streaks/services/streakStorage'),
    deadlines: require('@/features/student/services/deadlineStorage') as typeof import('@/features/student/services/deadlineStorage'),
    studyContent: require('@/features/student/services/studyContentStorage') as typeof import('@/features/student/services/studyContentStorage'),
    studyProgress: require('@/features/student/services/studyProgressStorage') as typeof import('@/features/student/services/studyProgressStorage'),
    secure: require('@/services/supabase/secureSessionStorage') as typeof import('@/services/supabase/secureSessionStorage'),
    supabase: () => client.getSupabaseClient(),
  };
  /* eslint-enable @typescript-eslint/no-require-imports */
  return app;
}

export type App = ReturnType<typeof loadAppModules>;

const launched: App[] = [];

/** Stops auto-refresh timers of every client created by launchApp(). Call in afterEach/afterAll. */
export async function shutdownApps(): Promise<void> {
  while (launched.length > 0) {
    const app = launched.pop();
    if (app && app.client.isSupabaseConfigured()) {
      await app.supabase().auth.stopAutoRefresh();
    }
  }
}

// ------------------------------------------------------------------ server side

let admin: SupabaseClient | null = null;

/** Service-role client (bypasses RLS) for arranging and asserting server state. */
export function adminClient(): SupabaseClient {
  if (!admin) {
    admin = createClient(LOCAL_SUPABASE_URL, LOCAL_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return admin;
}

const createdUsers = new Set<string>();

/** Registers a user (e.g. an anonymous one created by the app) for deleteTestUsers(). */
export function trackUser(userId: string | null | undefined): void {
  if (userId) createdUsers.add(userId);
}

export function uniqueEmail(): string {
  return `jest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@test.local`;
}

export function rid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Permanent (confirmed email) user created with the admin API. */
export async function createPermanentUser(): Promise<{ id: string; email: string }> {
  const email = uniqueEmail();
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');
  trackUser(data.user.id);
  return { id: data.user.id, email };
}

export type Tokens = { access_token: string; refresh_token: string; userId: string };

/**
 * Signs `email` in without sending mail (magic-link token from the admin API, verified as an
 * email OTP) on a throwaway client, and returns the session tokens. Hand them to the app's
 * client with `app.supabase().auth.setSession(tokens)` to switch the "phone" to that user.
 */
export async function tokensFor(email: string): Promise<Tokens> {
  const { data, error } = await adminClient().auth.admin.generateLink({ type: 'magiclink', email });
  if (error) throw error;
  const verifier = createClient(LOCAL_SUPABASE_URL, LOCAL_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const verified = await verifier.auth.verifyOtp({
    type: 'email',
    token_hash: data.properties.hashed_token,
  });
  if (verified.error || !verified.data.session) {
    throw verified.error ?? new Error('verifyOtp returned no session');
  }
  return {
    access_token: verified.data.session.access_token,
    refresh_token: verified.data.session.refresh_token,
    userId: verified.data.session.user.id,
  };
}

/** A real 6-digit sign-in code for `email` (what the user would read in the email). */
export async function signInCodeFor(email: string): Promise<string> {
  const { data, error } = await adminClient().auth.admin.generateLink({ type: 'magiclink', email });
  if (error) throw error;
  return data.properties.email_otp;
}

/** Switches the app's client to `email`'s account (like a finished sign-in). */
export async function signInAs(app: App, email: string): Promise<string> {
  const tokens = await tokensFor(email);
  const { error } = await app.supabase().auth.setSession(tokens);
  if (error) throw error;
  return tokens.userId;
}

/** Deletes every user created or tracked by this test file (rows cascade). */
export async function deleteTestUsers(): Promise<void> {
  for (const id of createdUsers) {
    const { error } = await adminClient().auth.admin.deleteUser(id);
    if (error) console.warn(`deleteTestUsers: ${id}: ${error.message}`);
  }
  createdUsers.clear();
}

type Row = Record<string, unknown>;

/** All rows of `table` for `userId` (service role). */
export async function rowsOf(table: string, userId: string, column = 'user_id'): Promise<Row[]> {
  const { data, error } = await adminClient().from(table).select('*').eq(column, userId);
  if (error) throw error;
  return (data ?? []) as Row[];
}

export async function insertRows(table: string, rows: Row | Row[]): Promise<void> {
  // defaultToNull: false -> columns missing from some rows of a bulk insert get their DB default.
  const { error } = await adminClient().from(table).insert(Array.isArray(rows) ? rows : [rows], { defaultToNull: false });
  if (error) throw new Error(`insert ${table}: ${error.message}`);
}

/** Per-day count of study_sessions rows for `userId`. */
export async function studySessionCounts(userId: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const row of await rowsOf('study_sessions', userId)) {
    const day = String(row.started_at).slice(0, 10);
    out[day] = (out[day] ?? 0) + 1;
  }
  return out;
}

export function sortedIds(rows: Row[], key = 'id'): string[] {
  return rows.map((r) => String(r[key])).sort();
}
