/**
 * Startup validation for Supabase configuration.
 * Use before rendering the app to avoid broken session/auth state.
 */

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export interface SupabaseEnvValidation {
  valid: boolean;
  url: string;
  anonKey: string;
  message?: string;
}

/**
 * Validates that required Supabase env vars are present and non-empty.
 * Call once at app startup (e.g. in App.tsx).
 */
export function validateSupabaseEnv(): SupabaseEnvValidation {
  const url = SUPABASE_URL.trim();
  const anonKey = SUPABASE_ANON_KEY.trim();

  if (!url) {
    return {
      valid: false,
      url: '',
      anonKey: '',
      message: 'Missing EXPO_PUBLIC_SUPABASE_URL. Add it to .env or app config.',
    };
  }

  if (!anonKey) {
    return {
      valid: false,
      url,
      anonKey: '',
      message: 'Missing EXPO_PUBLIC_SUPABASE_ANON_KEY. Add it to .env or app config.',
    };
  }

  if (!url.startsWith('https://')) {
    return {
      valid: false,
      url,
      anonKey,
      message: 'EXPO_PUBLIC_SUPABASE_URL must start with https://',
    };
  }

  return { valid: true, url, anonKey };
}

/**
 * Get the same URL/key used by the Supabase client (for consistent validation).
 */
export function getSupabaseEnv() {
  return {
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
  };
}
