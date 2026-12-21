import { fencedFetch } from '@/services/supabase/requestFence';
import { secureSessionStorage } from '@/services/supabase/secureSessionStorage';
import Constants from 'expo-constants';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const extra = Constants.expoConfig?.extra as
  | { supabaseUrl?: string; supabaseAnonKey?: string }
  | undefined;

export const supabaseUrl = extra?.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const supabaseAnonKey =
  extra?.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** True when the Supabase env vars are set. Backend calls are skipped when false. */
export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function assertSupabaseEnv(): { url: string; anonKey: string } {
  if (!supabaseUrl) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_URL. Set it in your Expo env before using the backend.'
    );
  }
  if (!supabaseAnonKey) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_ANON_KEY. Set it in your Expo env before using the backend.'
    );
  }
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (supabaseClient) return supabaseClient;
  const { url, anonKey } = assertSupabaseEnv();
  supabaseClient = createClient(url, anonKey, {
    auth: {
      // Encrypted at rest; migrates the older plain AsyncStorage session on first read.
      storage: secureSessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    // Lets an account switch block and drain data requests (see requestFence.ts).
    global: { fetch: fencedFetch },
  });
  return supabaseClient;
}

// No eager `export const supabase = getSupabaseClient()`: creating the client at import
// time threw when env vars were missing and crashed every screen that imports a storage
// module. Callers use getSupabaseClient() inside their own try/catch.
