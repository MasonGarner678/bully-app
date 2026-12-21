/**
 * Phase 3 (ADR 0003): turn the anonymous user into a permanent account, or sign in to an
 * existing account on this device.
 *
 * - Upgrade (`requestEmailUpgrade` / `confirmEmailUpgrade` / `upgradeWithApple` / `upgradeWithGoogle`)
 *   keeps the same user id, so all synced rows and the RevenueCat customer carry over.
 * - If the email / Apple / Google identity already belongs to another account the result is
 *   `{ status: 'conflict', method }`; the UI then offers the matching sign-in function.
 * - Sign-in (`signInWithEmailOtp` / `verifySignInCode` / `signInWithApple` / `signInWithGoogle`)
 *   may switch to a different user id. Then local-only items are pushed to that account
 *   (initial seed in merge mode) and RevenueCat is switched to the new app user id.
 *
 * Every function resolves to a typed result and never throws.
 */

import { configurePurchases } from '@/features/plus/services/revenueCat';
import {
  allowNewAccountOnce,
  ensureSession,
  getSessionUserId,
  isAnonymousUser,
  isSessionRecoveryRequired,
  isSessionStorageUnavailable,
} from '@/services/auth/session';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase/client';
import { beginAccountSwitch, endAccountSwitch, runInitialSeed } from '@/services/sync/initialSeed';
import { logger } from '@/shared/services/logger';

import { toFailure, type AuthResult, type SendCodeResult } from './authResult';
import { getAppleIdToken, getGoogleIdToken, type IdTokenResult } from './nativeIdTokens';

export type { AuthMethod, AuthResult, SendCodeResult } from './authResult';
export { isAppleSignInAvailable, isGoogleSignInAvailable } from './nativeIdTokens';

const NOT_CONFIGURED = {
  status: 'unavailable',
  reason: 'Accounts are not set up in this build.',
} as const;
const NO_SESSION = {
  status: 'error',
  message: 'Couldn’t reach the server. Check your connection and try again.',
} as const;

/**
 * The session was lost on a phone whose data belongs to an account (see ensureSession). An
 * upgrade would start a NEW account with that data; the user has to sign in to theirs instead.
 */
const SIGN_IN_TO_RESTORE = {
  status: 'unavailable',
  reason: 'This phone was signed out. Sign in to your account to sync again; your data is still here.',
} as const;

/** Lost session that a sign-in may replace (not merely an unreadable keychain: that session may still be valid). */
async function canRecoverBySignIn(): Promise<boolean> {
  return (await isSessionRecoveryRequired()) && !(await isSessionStorageUnavailable());
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** After a sign-in that changed the user id: merge local data into that account, switch RevenueCat. */
async function afterUserSwitch(newUserId: string): Promise<boolean> {
  let synced = false;
  try {
    // false = offline or failed; the merge stays pending and finishes on a later launch.
    synced = await runInitialSeed({ mergeWithRemote: true });
  } catch (error) {
    logger.warn('accountUpgrade.seedAfterSwitch', error);
  }
  // configurePurchases calls Purchases.logIn when it was already configured for another id.
  await configurePurchases(newUserId);
  return synced;
}

async function finishSignIn(previousUserId: string | null, newUserId: string | undefined): Promise<AuthResult> {
  if (!newUserId) return { status: 'error', message: 'Sign-in failed. Try again.' };
  const userChanged = previousUserId !== newUserId;
  const synced = userChanged ? await afterUserSwitch(newUserId) : true;
  logger.info('accountUpgrade.signedIn', { userChanged, synced });
  return { status: 'ok', userId: newUserId, userChanged, synced };
}

// ---------------------------------------------------------------- Upgrade (same user id)

/** Step 1 of the email upgrade: emails a code to `email`. */
export async function requestEmailUpgrade(email: string): Promise<SendCodeResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  try {
    if (!(await ensureSession())) return (await canRecoverBySignIn()) ? SIGN_IN_TO_RESTORE : NO_SESSION;
    const { error } = await getSupabaseClient().auth.updateUser({ email: normalizeEmail(email) });
    if (error) {
      logger.warn('accountUpgrade.requestEmailUpgrade', error);
      return toFailure(error, 'email');
    }
    return { status: 'sent' };
  } catch (error) {
    logger.warn('accountUpgrade.requestEmailUpgrade', error);
    return toFailure(error, 'email');
  }
}

/** Step 2 of the email upgrade: confirms the code; the user id stays the same. */
export async function confirmEmailUpgrade(email: string, code: string): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  try {
    const { data, error } = await getSupabaseClient().auth.verifyOtp({
      email: normalizeEmail(email),
      token: code.trim(),
      type: 'email_change',
    });
    if (error) {
      logger.warn('accountUpgrade.confirmEmailUpgrade', error);
      return toFailure(error, 'email');
    }
    const userId = data.user?.id;
    return userId ? { status: 'ok', userId, userChanged: false, synced: true } : NO_SESSION;
  } catch (error) {
    logger.warn('accountUpgrade.confirmEmailUpgrade', error);
    return toFailure(error, 'email');
  }
}

async function linkIdToken(
  method: 'apple' | 'google',
  getToken: () => Promise<IdTokenResult>
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  try {
    if (!(await ensureSession())) {
      // Lost session: Apple/Google sign-in finds the existing account (or creates one) and merges.
      if (await canRecoverBySignIn()) return signInIdToken(method, getToken);
      return NO_SESSION;
    }
    const token = await getToken();
    if (token.status !== 'ok') return token;
    const { data, error } = await getSupabaseClient().auth.linkIdentity({
      provider: method,
      token: token.token,
      nonce: token.nonce,
    });
    if (error) {
      logger.warn(`accountUpgrade.link.${method}`, error);
      return toFailure(error, method);
    }
    const userId = data.user?.id;
    return userId ? { status: 'ok', userId, userChanged: false, synced: true } : NO_SESSION;
  } catch (error) {
    logger.warn(`accountUpgrade.link.${method}`, error);
    return toFailure(error, method);
  }
}

export function upgradeWithApple(): Promise<AuthResult> {
  return linkIdToken('apple', getAppleIdToken);
}

export function upgradeWithGoogle(): Promise<AuthResult> {
  return linkIdToken('google', getGoogleIdToken);
}

// ---------------------------------------------------------------- Sign in (may switch user id)

const SIGNED_IN_ALREADY = {
  status: 'unavailable',
  reason: 'You are already signed in to a saved account. Switching accounts isn’t supported yet.',
} as const;

/**
 * Signing in may replace the current user. Only allowed from an anonymous (or missing) session:
 * merging one saved account's data into another is not supported (no sign-out flow yet).
 */
async function canSwitchAccount(): Promise<boolean> {
  // An unreadable session storage reads as "no session", but a valid session may be stored:
  // signing in now would overwrite it.
  if (await isSessionStorageUnavailable()) return false;
  return (await getSessionUserId()) === null || (await isAnonymousUser());
}

const SIGN_IN_IN_PROGRESS = {
  status: 'error',
  message: 'A sign-in is already in progress.',
} as const;

/**
 * One sign-in at a time (double tap, Apple and email at once). A second, overlapping switch
 * would record the half-switched account as the one to merge from, and its merge could run
 * with the other sign-in's session. Taken synchronously, before any await.
 */
let signInBusy = false;

async function exclusiveSignIn(run: () => Promise<AuthResult>): Promise<AuthResult> {
  if (signInBusy) return SIGN_IN_IN_PROGRESS;
  signInBusy = true;
  try {
    return await run();
  } finally {
    signInBusy = false;
  }
}

/** Holds the seed lock (initialSeed.ts) around the session switch and the follow-up merge. */
async function withAccountSwitch(run: () => Promise<AuthResult>): Promise<AuthResult> {
  try {
    // Inside the try: if begin fails part-way (storage error), end still releases the lock.
    await beginAccountSwitch();
    return await run();
  } finally {
    await endAccountSwitch();
  }
}

/** Emails a sign-in code. Never creates a new account. */
export async function signInWithEmailOtp(email: string): Promise<SendCodeResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  if (!(await canSwitchAccount())) return SIGNED_IN_ALREADY;
  try {
    const { error } = await getSupabaseClient().auth.signInWithOtp({
      email: normalizeEmail(email),
      options: { shouldCreateUser: false },
    });
    if (error) {
      logger.warn('accountUpgrade.signInWithEmailOtp', error);
      return toFailure(error, 'email');
    }
    return { status: 'sent' };
  } catch (error) {
    logger.warn('accountUpgrade.signInWithEmailOtp', error);
    return toFailure(error, 'email');
  }
}

export function verifySignInCode(email: string, code: string): Promise<AuthResult> {
  return exclusiveSignIn(() => verifySignInCodeNow(email, code));
}

async function verifySignInCodeNow(email: string, code: string): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  if (!(await canSwitchAccount())) return SIGNED_IN_ALREADY;
  try {
    return await withAccountSwitch(async () => {
      const previous = await getSessionUserId();
      const { data, error } = await getSupabaseClient().auth.verifyOtp({
        email: normalizeEmail(email),
        token: code.trim(),
        type: 'email',
      });
      if (error) {
        logger.warn('accountUpgrade.verifySignInCode', error);
        return toFailure(error, 'email');
      }
      return finishSignIn(previous, data.user?.id);
    });
  } catch (error) {
    logger.warn('accountUpgrade.verifySignInCode', error);
    return toFailure(error, 'email');
  }
}

function signInIdToken(method: 'apple' | 'google', getToken: () => Promise<IdTokenResult>): Promise<AuthResult> {
  return exclusiveSignIn(() => signInIdTokenNow(method, getToken));
}

async function signInIdTokenNow(
  method: 'apple' | 'google',
  getToken: () => Promise<IdTokenResult>
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  if (!(await canSwitchAccount())) return SIGNED_IN_ALREADY;
  try {
    const token = await getToken();
    if (token.status !== 'ok') return token;
    return await withAccountSwitch(async () => {
      const previous = await getSessionUserId();
      const { data, error } = await getSupabaseClient().auth.signInWithIdToken({
        provider: method,
        token: token.token,
        nonce: token.nonce,
      });
      if (error) {
        logger.warn(`accountUpgrade.signIn.${method}`, error);
        return toFailure(error, method);
      }
      return finishSignIn(previous, data.user?.id);
    });
  } catch (error) {
    logger.warn(`accountUpgrade.signIn.${method}`, error);
    return toFailure(error, method);
  }
}

export function signInWithApple(): Promise<AuthResult> {
  return signInIdToken('apple', getAppleIdToken);
}

export function signInWithGoogle(): Promise<AuthResult> {
  return signInIdToken('google', getGoogleIdToken);
}

// ---------------------------------------------------------------- Start again (lost session)

/**
 * After the session was lost on a synced phone, the user may choose to start a new synced
 * account instead of signing in (the only way for a lost anonymous account, which has no
 * sign-in method). Explicit choice only: creates a new anonymous user and merges this phone's
 * data into it; the old account and its server data are left untouched.
 */
export function startNewSyncedAccount(): Promise<AuthResult> {
  return exclusiveSignIn(async () => {
    if (!isSupabaseConfigured()) return NOT_CONFIGURED;
    try {
      if (await getSessionUserId()) return { status: 'unavailable', reason: 'This phone is already syncing.' };
      if (!(await isSessionRecoveryRequired())) return NO_SESSION;
      if (!(await allowNewAccountOnce())) {
        return { status: 'unavailable', reason: 'Your phone’s secure storage is locked. Unlock the phone and try again.' };
      }
      const userId = await ensureSession();
      if (!userId) return NO_SESSION;
      let synced = false;
      try {
        // Device seeded for another user => this seed merges (initialSeed.ts).
        synced = await runInitialSeed();
      } catch (error) {
        logger.warn('accountUpgrade.startNewSyncedAccount.seed', error);
      }
      await configurePurchases(userId);
      logger.info('accountUpgrade.startNewSyncedAccount', { synced });
      return { status: 'ok', userId, userChanged: true, synced };
    } catch (error) {
      logger.warn('accountUpgrade.startNewSyncedAccount', error);
      return { status: 'error', message: 'Couldn’t start syncing. Check your connection and try again.' };
    }
  });
}
