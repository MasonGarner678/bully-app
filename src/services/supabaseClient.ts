import 'react-native-get-random-values';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getAuthStorage } from '@/utils/authStorage';
import { getSupabaseEnv } from '@/config/supabaseEnv';

const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseEnv();

const storage = getAuthStorage();

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
