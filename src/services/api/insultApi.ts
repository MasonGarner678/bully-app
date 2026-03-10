import { supabase } from '../supabaseClient';
import type { Insult } from '@/types/modeTypes';
import type { InsultLevel } from '@/types/userTypes';

/**
 * Fetch a random insult for the given intensity and optional mode.
 */
export async function getRandomInsult(
  intensityLevel: InsultLevel,
  modeType?: string | null
): Promise<Insult | null> {
  let query = supabase
    .from('insults')
    .select('*')
    .eq('intensity_level', intensityLevel);

  if (modeType) {
    query = query.or(`mode_type.eq.${modeType},mode_type.is.null`);
  } else {
    query = query.is('mode_type', null);
  }

  const { data, error } = await query;

  if (error || !data?.length) return null;
  const random = data[Math.floor(Math.random() * data.length)];
  return random as Insult;
}

/**
 * Log that an insult was sent (for analytics). Typically called from Edge Function
 * or after sending push; we can also insert into notifications table.
 */
export async function logInsultNotification(userId: string, message: string): Promise<void> {
  await supabase.from('notifications').insert({
    user_id: userId,
    message,
  });
}
