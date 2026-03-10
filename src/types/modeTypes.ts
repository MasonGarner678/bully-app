/**
 * Mode and domain types for Bully app
 */

export type ModeType = 'student' | 'gym' | 'finance';

export interface UserMode {
  id: string;
  user_id: string;
  mode_type: ModeType;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject: string;
  duration_minutes: number;
  session_date: string;
}

export interface Workout {
  id: string;
  user_id: string;
  workout_name: string;
  notes: string | null;
  completed: boolean;
  workout_date: string;
}

export interface FinanceLog {
  id: string;
  user_id: string;
  amount_saved: number;
  weekly_goal: number;
  entry_date: string;
}

export interface Streak {
  id: string;
  user_id: string;
  mode_type: 'student' | 'gym';
  current_streak: number;
  last_completed_date: string | null;
}

export interface Insult {
  id: string;
  insult_text: string;
  intensity_level: number;
  mode_type: ModeType | null;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  message: string;
  sent_at: string;
}

export const MODE_LABELS: Record<ModeType, string> = {
  student: 'Student',
  gym: 'Gym',
  finance: 'Finance',
};
