import { supabase } from './supabaseClient';
import type { UserProfile } from '@/types/userTypes';
import type { UserMode, ModeType } from '@/types/modeTypes';

/**
 * Create or ensure user profile exists after signup (call from app after auth).
 */
export async function createUser(profile: Partial<UserProfile>): Promise<UserProfile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('users')
    .upsert({
      id: user.id,
      email: profile.email ?? user.email ?? null,
      phone: profile.phone ?? user.phone ?? null,
      insult_level: profile.insult_level ?? 1,
      notifications_enabled: profile.notifications_enabled ?? true,
      bully_plus_active: profile.bully_plus_active ?? false,
      bully_plus_expiration: profile.bully_plus_expiration ?? null,
    }, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) throw error;
  return data as UserProfile;
}

/**
 * Activate a mode for the current user.
 */
export async function activateMode(modeType: ModeType): Promise<UserMode | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('user_modes')
    .upsert({ user_id: user.id, mode_type: modeType }, { onConflict: 'user_id,mode_type' })
    .select('*')
    .single();

  if (error) throw error;
  return data as UserMode;
}

/**
 * Get user profile by id (current user).
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) return null;
  return data as UserProfile;
}

/**
 * Get active modes for current user.
 */
export async function getUserModes(userId: string): Promise<UserMode[]> {
  const { data, error } = await supabase
    .from('user_modes')
    .select('*')
    .eq('user_id', userId);

  if (error) return [];
  return (data ?? []) as UserMode[];
}

/**
 * Update user profile (insult_level, notifications_enabled, etc.).
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'insult_level' | 'notifications_enabled'>>
): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data as UserProfile;
}
