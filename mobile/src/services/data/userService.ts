import type { ModeId } from '@/shared/data/modes';
import type { StreakStats } from '@/shared/data/mock';
import { getSupabaseClient } from '@/services/supabase/client';
import { getSessionUserId } from '@/services/auth/session';

export type BackendModeId = ModeId | 'student' | 'group' | 'plus' | 'finance';

export interface ProfileRecord {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_uri: string | null;
  bully_intensity: 'light' | 'medium' | 'ruthless';
  appearance_preference: 'light' | 'dark';
  notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserModeStateRecord {
  id: string;
  user_id: string;
  mode_id: BackendModeId;
  data: Record<string, unknown>;
  updated_at: string;
}

/**
 * User id from the stored session. Uses getSession (local, no network) rather than
 * getUser: RLS on the server is what actually enforces identity.
 */
export async function requireAuthenticatedUserId(): Promise<string> {
  const userId = await getSessionUserId();
  if (!userId) {
    throw new Error('Authenticated Supabase user required for backend data access.');
  }
  return userId;
}

export async function getProfile(): Promise<ProfileRecord | null> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle<ProfileRecord>();
  if (error) throw error;
  return data;
}

export async function upsertProfile(
  patch: Partial<Omit<ProfileRecord, 'id' | 'created_at' | 'updated_at'>>
): Promise<ProfileRecord> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const payload = {
    id: userId,
    ...patch,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload)
    .select('*')
    .single<ProfileRecord>();
  if (error) throw error;
  return data;
}

export async function getModeState(modeId: BackendModeId): Promise<UserModeStateRecord | null> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('user_mode_state')
    .select('*')
    .eq('user_id', userId)
    .eq('mode_id', modeId)
    .maybeSingle<UserModeStateRecord>();
  if (error) throw error;
  return data;
}

/** `asUserId`: write for this user only (RLS refuses it under another user's session). */
export async function setModeState(
  modeId: BackendModeId,
  data: Record<string, unknown>,
  asUserId?: string
): Promise<UserModeStateRecord> {
  const supabase = getSupabaseClient();
  const userId = asUserId ?? (await requireAuthenticatedUserId());
  const payload = {
    user_id: userId,
    mode_id: modeId,
    data,
    updated_at: new Date().toISOString(),
  };
  const { data: saved, error } = await supabase
    .from('user_mode_state')
    .upsert(payload, { onConflict: 'user_id,mode_id' })
    .select('*')
    .single<UserModeStateRecord>();
  if (error) throw error;
  return saved;
}

export async function getStreak(modeId: BackendModeId): Promise<StreakStats> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('streaks')
    .select('current_streak,longest_streak,last_completed_date,group_id')
    .eq('user_id', userId)
    .eq('mode_id', modeId)
    .maybeSingle<{
      current_streak: number;
      longest_streak: number;
      last_completed_date: string | null;
      group_id?: string | null;
    }>();
  if (error) throw error;
  return data
    ? {
        current: data.current_streak,
        longest: data.longest_streak,
        lastCompletedDate: data.last_completed_date,
        groupId: data.group_id ?? undefined,
      }
    : { current: 0, longest: 0, lastCompletedDate: null };
}

/** `asUserId`: see setModeState. */
export async function upsertStreak(
  modeId: BackendModeId,
  streak: StreakStats,
  asUserId?: string
): Promise<StreakStats> {
  const supabase = getSupabaseClient();
  const userId = asUserId ?? (await requireAuthenticatedUserId());
  const payload = {
    user_id: userId,
    mode_id: modeId,
    current_streak: streak.current,
    longest_streak: streak.longest,
    last_completed_date: streak.lastCompletedDate,
    group_id: streak.groupId ?? null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('streaks')
    .upsert(payload, { onConflict: 'user_id,mode_id' })
    .select('current_streak,longest_streak,last_completed_date,group_id')
    .single<{
      current_streak: number;
      longest_streak: number;
      last_completed_date: string | null;
      group_id?: string | null;
    }>();
  if (error) throw error;
  return {
    current: data.current_streak,
    longest: data.longest_streak,
    lastCompletedDate: data.last_completed_date,
    groupId: data.group_id ?? undefined,
  };
}

export async function savePushToken(token: string, platform: string): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('push_tokens').upsert(
    {
      user_id: userId,
      token,
      platform,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,token' }
  );
  if (error) throw error;
}

export async function listNotifications(limit = 50) {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
