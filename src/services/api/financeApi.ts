import { supabase } from '../supabaseClient';
import type { FinanceLog } from '@/types/modeTypes';

export async function logFinanceEntry(params: {
  amount_saved: number;
  weekly_goal: number;
  entry_date: string;
}): Promise<FinanceLog | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('finance_logs')
    .insert({
      user_id: user.id,
      amount_saved: params.amount_saved,
      weekly_goal: params.weekly_goal,
      entry_date: params.entry_date,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as FinanceLog;
}

export async function getFinanceLogsByDateRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<FinanceLog[]> {
  const { data, error } = await supabase
    .from('finance_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('entry_date', startDate)
    .lte('entry_date', endDate)
    .order('entry_date', { ascending: false });

  if (error) return [];
  return (data ?? []) as FinanceLog[];
}
