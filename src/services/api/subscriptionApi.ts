import { supabase } from '../supabaseClient';
import type { UserProfile } from '@/types/userTypes';

/**
 * Check if user has active Bully+ subscription (local profile + optional Stripe check).
 */
export async function checkSubscriptionStatus(userId: string): Promise<{
  active: boolean;
  expiration: string | null;
}> {
  const { data, error } = await supabase
    .from('users')
    .select('bully_plus_active, bully_plus_expiration')
    .eq('id', userId)
    .single();

  if (error || !data) return { active: false, expiration: null };

  const profile = data as Pick<UserProfile, 'bully_plus_active' | 'bully_plus_expiration'>;
  const expiration = profile.bully_plus_expiration;
  const now = new Date().toISOString();
  const active = profile.bully_plus_active && (!expiration || expiration > now);

  return { active, expiration };
}

/**
 * Set subscription status (called by Stripe webhook or after successful purchase).
 */
export async function setSubscriptionStatus(
  userId: string,
  active: boolean,
  expiration: string | null
): Promise<void> {
  await supabase
    .from('users')
    .update({
      bully_plus_active: active,
      bully_plus_expiration: expiration,
    })
    .eq('id', userId);
}
