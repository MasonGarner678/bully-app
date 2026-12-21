/**
 * Anonymous-first auth.
 *
 * On launch we make sure a Supabase session exists, creating an anonymous user if needed,
 * so Row Level Security has an `auth.uid()` and sync can work without a sign-up screen.
 * The user can attach an email later (supabase.auth.updateUser) without losing data,
 * because the user id stays the same.
 *
 * Requires "Allow anonymous sign-ins" in Supabase Auth settings.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase/client';
import { isSessionKeyUnavailable } from '@/services/supabase/secureSessionStorage';
import { ALLOW_NEW_ACCOUNT_KEY, PERMANENT_ACCOUNT_KEY, hasSeededOtherUser } from '@/services/sync/seedMarkers';
import { logger } from '@/shared/services/logger';

let pending: Promise<string | null> | null = null;

/**
 * Reads the stored session. `unreadable` = the session storage itself failed (e.g. keychain not
 * available yet); the stored session may still be fine, so callers must not replace it.
 */
async function readStoredSession(): Promise<{ userId: string | null; unreadable: boolean; user?: SessionUser }> {
  try {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) {
      logger.warn('session.getSession', error);
      return { userId: null, unreadable: false };
    }
    return { userId: data.session?.user.id ?? null, unreadable: false, user: data.session?.user };
  } catch (error) {
    logger.warn('session.getSession.storage', error);
    return { userId: null, unreadable: true };
  }
}

/** Current signed-in user id from the locally stored session (no network). */
export async function getSessionUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  return (await readStoredSession()).userId;
}

/**
 * True when the session storage could not be read (keychain locked, storage error). A session
 * may still be stored: nothing may replace it (no new account, no sign-in over it).
 */
export async function isSessionStorageUnavailable(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const { unreadable } = await readStoredSession();
  return unreadable || isSessionKeyUnavailable();
}

/**
 * True when there is no usable session but this phone's data belongs to an account (see
 * ensureSession): the app stays local-only until the user signs in, or explicitly chooses to
 * start a new synced account (allowNewAccountOnce).
 */
export async function isSessionRecoveryRequired(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const { userId, unreadable } = await readStoredSession();
  if (userId) return false;
  return unreadable || isSessionKeyUnavailable() || (await hasSeededOtherUser(null));
}

/** True when this phone has held a saved (non-anonymous) account; used for the recovery wording. */
export async function wasPermanentAccountOnDevice(): Promise<boolean> {
  return (await AsyncStorage.getItem(PERMANENT_ACCOUNT_KEY)) === 'true';
}

async function rememberPermanentAccount(user: SessionUser | null | undefined): Promise<void> {
  if (!user || user.is_anonymous !== false) return;
  try {
    await AsyncStorage.setItem(PERMANENT_ACCOUNT_KEY, 'true');
  } catch (error) {
    logger.warn('session.rememberPermanentAccount', error);
  }
}

/**
 * The user's explicit choice (account screen) to start a new synced account after the session
 * was lost: lets the next ensureSession() create an anonymous user once. The phone's data is
 * then merged into it (initialSeed: device seeded for another user => merge); the old account's
 * server data is not touched. Refused while the session storage is unreadable.
 */
export async function allowNewAccountOnce(): Promise<boolean> {
  if (await isSessionStorageUnavailable()) return false;
  await AsyncStorage.setItem(ALLOW_NEW_ACCOUNT_KEY, 'true');
  return true;
}

/**
 * Returns the user id, signing in anonymously first if there is no session.
 * Returns null when Supabase isn't configured or sign-in fails (e.g. offline);
 * the app keeps working on local data in that case.
 */
export function ensureSession(): Promise<string | null> {
  if (!pending) {
    pending = (async () => {
      if (!isSupabaseConfigured()) return null;
      const { userId: existing, unreadable, user } = await readStoredSession();
      if (existing) {
        // Runs on every launch (AuthBootstrap): remember a saved account for recovery wording.
        await rememberPermanentAccount(user);
        return existing;
      }
      // Never create a new anonymous user over a session we merely failed to read: that would
      // overwrite it and orphan the account. Stay local-only and retry on the next call.
      if (unreadable || isSessionKeyUnavailable()) {
        logger.warn('session.ensureSession.storageUnavailable');
        return null;
      }
      // No session, but this phone's data was already synced for an account: the session was
      // lost (corrupted, key lost, signed out by the server). A missing session is not
      // permission to start a new account with that data. Stay local-only until the user signs
      // in, or explicitly chooses a new account (allowNewAccountOnce); their data stays on the
      // phone and on the server, untouched.
      const allowNew = (await AsyncStorage.getItem(ALLOW_NEW_ACCOUNT_KEY)) === 'true';
      if (!allowNew && (await hasSeededOtherUser(null))) {
        logger.warn('session.ensureSession.recoveryRequired');
        return null;
      }

      const { data, error } = await getSupabaseClient().auth.signInAnonymously();
      if (error) {
        logger.warn('session.signInAnonymously', error);
        return null;
      }
      if (allowNew) await AsyncStorage.removeItem(ALLOW_NEW_ACCOUNT_KEY);
      return data.user?.id ?? null;
    })().finally(() => {
      pending = null;
    });
  }
  return pending;
}

/** True when the current user has no email/identity attached yet. */
export async function isAnonymousUser(): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const { data } = await getSupabaseClient().auth.getSession();
  return data.session?.user.is_anonymous ?? true;
}

export type AccountProvider = 'email' | 'apple' | 'google' | (string & {});

/** What the UI needs to show about the current account. */
export type AccountInfo = {
  /** Null when Supabase isn't configured or there is no session yet. */
  userId: string | null;
  isAnonymous: boolean;
  email: string | null;
  /** Email waiting for its confirmation code (anonymous email upgrade in progress). */
  pendingEmail: string | null;
  /** Linked sign-in methods, excluding the anonymous one. */
  providers: AccountProvider[];
  /** No usable session, but this phone's data belongs to an account: sign in to sync again. */
  needsSignIn: boolean;
  /** This phone has held a saved account (so "sign in" can work; otherwise only "start again"). */
  hadSavedAccount: boolean;
};

const EMPTY_ACCOUNT: AccountInfo = {
  userId: null,
  isAnonymous: true,
  email: null,
  pendingEmail: null,
  providers: [],
  needsSignIn: false,
  hadSavedAccount: false,
};

type SessionUser = {
  id: string;
  is_anonymous?: boolean;
  email?: string;
  new_email?: string;
  identities?: { provider: string }[];
  app_metadata?: { providers?: unknown };
};

export function toAccountInfo(user: SessionUser | null | undefined): AccountInfo {
  if (!user) return EMPTY_ACCOUNT;
  const fromIdentities = (user.identities ?? []).map((i) => i.provider);
  const fromMeta = Array.isArray(user.app_metadata?.providers)
    ? (user.app_metadata.providers as unknown[]).filter((p): p is string => typeof p === 'string')
    : [];
  const providers = Array.from(new Set([...fromIdentities, ...fromMeta])).filter(
    (p) => p !== 'anonymous'
  );
  return {
    userId: user.id,
    isAnonymous: user.is_anonymous ?? providers.length === 0,
    email: user.email ? user.email : null,
    pendingEmail: user.new_email ? user.new_email : null,
    providers,
    needsSignIn: false,
    hadSavedAccount: user.is_anonymous === false,
  };
}

/** AccountInfo when there is no session (recovery state computed from storage). */
async function signedOutAccountInfo(): Promise<AccountInfo> {
  const [needsSignIn, hadSavedAccount] = await Promise.all([
    isSessionRecoveryRequired(),
    wasPermanentAccountOnDevice(),
  ]);
  return { ...EMPTY_ACCOUNT, needsSignIn, hadSavedAccount };
}

/** Current account state from the locally stored session (no network). */
export async function getAccountInfo(): Promise<AccountInfo> {
  if (!isSupabaseConfigured()) return EMPTY_ACCOUNT;
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) {
    logger.warn('session.getAccountInfo', error);
    return EMPTY_ACCOUNT;
  }
  if (!data.session) return signedOutAccountInfo();
  await rememberPermanentAccount(data.session.user);
  return toAccountInfo(data.session.user);
}

/**
 * Calls `listener` whenever the auth state changes (sign-in, upgrade, token refresh, sign-out).
 * Returns an unsubscribe function.
 */
export function onAccountChange(listener: (info: AccountInfo) => void): () => void {
  if (!isSupabaseConfigured()) return () => undefined;
  const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
    // No awaiting inside this callback (supabase-js holds its auth lock while it runs).
    if (session?.user) {
      void rememberPermanentAccount(session.user);
      listener(toAccountInfo(session.user));
      return;
    }
    signedOutAccountInfo()
      .then(listener)
      .catch((error: unknown) => {
        logger.warn('session.onAccountChange.signedOut', error);
        listener(EMPTY_ACCOUNT);
      });
  });
  return () => data.subscription.unsubscribe();
}
