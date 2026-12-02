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

import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase/client';
import { logger } from '@/shared/services/logger';

let pending: Promise<string | null> | null = null;

/** Current signed-in user id from the locally stored session (no network). */
export async function getSessionUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) {
    logger.warn('session.getSessionUserId', error);
    return null;
  }
  return data.session?.user.id ?? null;
}

/**
 * Returns the user id, signing in anonymously first if there is no session.
 * Returns null when Supabase isn't configured or sign-in fails (e.g. offline);
 * the app keeps working on local data in that case.
 */
export function ensureSession(): Promise<string | null> {
  if (!pending) {
    pending = (async () => {
      const existing = await getSessionUserId();
      if (existing || !isSupabaseConfigured()) return existing;

      const { data, error } = await getSupabaseClient().auth.signInAnonymously();
      if (error) {
        logger.warn('session.signInAnonymously', error);
        return null;
      }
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
