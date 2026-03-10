import { supabase } from '../supabaseClient';
import type { Workout } from '@/types/modeTypes';

export async function logWorkout(params: {
  workout_name: string;
  notes?: string;
  completed?: boolean;
  workout_date: string;
}): Promise<Workout | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('workouts')
    .insert({
      user_id: user.id,
      workout_name: params.workout_name,
      notes: params.notes ?? null,
      completed: params.completed ?? true,
      workout_date: params.workout_date,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as Workout;
}

export async function getWorkoutsByDateRange(
  userId: string,
  startDate: string,
  endDate: string
): Promise<Workout[]> {
  const { data, error } = await supabase
    .from('workouts')
    .select('*')
    .eq('user_id', userId)
    .gte('workout_date', startDate)
    .lte('workout_date', endDate)
    .order('workout_date', { ascending: false });

  if (error) return [];
  return (data ?? []) as Workout[];
}
