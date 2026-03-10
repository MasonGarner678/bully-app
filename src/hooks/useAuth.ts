import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/services/supabaseClient';
import { createUser, getUserProfile } from '@/services/api';
import { logAuthError, logAuthInfo, toUserFacingMessage } from '@/utils/authLogger';
import type { UserProfile } from '@/types/userTypes';

const PROFILE_CREATION_ERROR =
  'We couldn’t set up your profile. Please try again or sign in if you already have an account.';

/**
 * Ensures the current session has a public.users row.
 * Returns the profile or null. On failure, logs and returns null (caller should sign out and set error).
 */
async function ensureProfile(sessionUserId: string, email?: string | null, phone?: string | null): Promise<UserProfile | null> {
  let profile = await getUserProfile(sessionUserId);
  if (profile) return profile;

  try {
    await createUser({
      email: email ?? undefined,
      phone: phone ?? undefined,
    });
    profile = await getUserProfile(sessionUserId);
    return profile ?? null;
  } catch (err) {
    logAuthError('ensureProfile (createUser failed)', err);
    throw err;
  }
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<{ access_token: string; refresh_token: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    let cancelled = false;

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (cancelled) return;

      setSession(s ? { access_token: s.access_token, refresh_token: s.refresh_token } : null);

      if (!s?.user?.id) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Valid session: ensure we have a profile (handle missing public.users row)
      ensureProfile(s.user.id, s.user.email, s.user.phone)
        .then((profile) => {
          if (cancelled) return;
          if (profile) {
            setUser(profile);
            setError(null);
          } else {
            setUser(null);
            setError(PROFILE_CREATION_ERROR);
            logAuthInfo('getSession', 'profile missing after createUser');
            supabase.auth.signOut().then(() => setSession(null));
          }
        })
        .catch((err) => {
          if (cancelled) return;
          setUser(null);
          setError(toUserFacingMessage(err));
          logAuthError('getSession (profile creation)', err);
          supabase.auth.signOut().then(() => {
            setSession(null);
          });
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (cancelled) return;

      setSession(s ? { access_token: s.access_token, refresh_token: s.refresh_token } : null);

      if (!s?.user?.id) {
        setUser(null);
        setError(null);
        setLoading(false);
        return;
      }

      if (event !== 'SIGNED_IN' && event !== 'INITIAL_SESSION') {
        const profile = await getUserProfile(s.user.id);
        setUser(profile ?? null);
        setLoading(false);
        return;
      }

      // SIGNED_IN or INITIAL_SESSION: ensure profile exists
      try {
        const profile = await ensureProfile(s.user.id, s.user.email, s.user.phone);
        if (cancelled) return;
        if (profile) {
          setUser(profile);
          setError(null);
        } else {
          setUser(null);
          setError(PROFILE_CREATION_ERROR);
          await supabase.auth.signOut();
          setSession(null);
        }
      } catch (err) {
        if (cancelled) return;
        setUser(null);
        setError(toUserFacingMessage(err));
        logAuthError('onAuthStateChange (profile creation)', err);
        await supabase.auth.signOut();
        setSession(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    setError(null);
    setLoading(true);

    const { error: e } = await supabase.auth.signInWithPassword({ email, password });

    if (e) {
      setError(toUserFacingMessage(e));
      logAuthError('signInWithEmail', e);
      setLoading(false);
      return false;
    }
    // Loading stays true until onAuthStateChange resolves profile or failure
    return true;
  };

  const signUpWithEmail = async (email: string, password: string): Promise<boolean> => {
    setError(null);
    setLoading(true);

    const { error: e } = await supabase.auth.signUp({ email, password });

    if (e) {
      setError(toUserFacingMessage(e));
      logAuthError('signUpWithEmail', e);
      setLoading(false);
      return false;
    }
    // Loading stays true until onAuthStateChange runs ensureProfile or failure
    return true;
  };

  const signOut = async () => {
    setError(null);
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  const refreshProfile = async () => {
    if (!user?.id) return;
    const profile = await getUserProfile(user.id);
    if (profile) setUser(profile);
  };

  return {
    user,
    session,
    loading,
    error,
    clearError,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    refreshProfile,
    isAuthenticated: !!user && !!session,
  };
}
