/**
 * Supabase browser/client — use anon key only (from env), never service role.
 * TODO: Move AI, premium gates, and Stripe webhook validation to Supabase Edge Functions.
 */
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { supabaseUrl?: string; supabaseAnonKey?: string } | undefined;

export const supabaseUrl = extra?.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const supabaseAnonKey = extra?.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Lazy client when @supabase/supabase-js is wired; avoids shipping secrets in source. */
export function getSupabaseClient(): null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  // TODO: createClient(supabaseUrl, supabaseAnonKey) when backend is connected
  return null;
}
