import { supabase } from '../supabaseClient';
import type { StudySession } from '@/types/modeTypes';

export async function logStudySession(params: {
  subject: string;
  duration_minutes: number;
  session_date: string;
}): Promise<StudySession | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('study_sessions')
    .insert({
      user_id: user.id,
      subject: params.subject,
      duration_minutes: params.duration_minutes,
      session_date: params.session_date,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as StudySession;
}

export async function getStudySessionsByDateRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<StudySession[]> {
  const { data, error } = await supabase
    .from('study_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('session_date', startDate)
    .lte('session_date', endDate)
    .order('session_date', { ascending: false });

  if (error) return [];
  return (data ?? []) as StudySession[];
}
