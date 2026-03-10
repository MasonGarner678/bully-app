import { supabase } from '../supabaseClient';
import type { Streak } from '@/types/modeTypes';

type StreakMode = 'student' | 'gym';

export async function getStreak(userId: string, modeType: StreakMode): Promise<Streak | null> {
  const { data, error } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .eq('mode_type', modeType)
    .single();

  if (error || !data) return null;
  return data as Streak;
}

export async function updateStreak(
  userId: string,
  modeType: StreakMode,
  newStreak: number,
  lastCompletedDate: string
): Promise<Streak | null> {
  const { data, error } = await supabase
    .from('streaks')
    .upsert(
      {
        user_id: userId,
        mode_type: modeType,
        current_streak: newStreak,
        last_completed_date: lastCompletedDate,
      },
      { onConflict: 'user_id,mode_type' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as Streak;
}

export async function resetStreak(userId: string, modeType: StreakMode): Promise<Streak | null> {
  const { data, error } = await supabase
    .from('streaks')
    .upsert(
      {
        user_id: userId,
        mode_type: modeType,
        current_streak: 0,
        last_completed_date: null,
      },
      { onConflict: 'user_id,mode_type' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as Streak;
}
