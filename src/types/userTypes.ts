/**
 * User-related types for Bully app
 */

export interface UserProfile {
  id: string;
  email: string | null;
  phone: string | null;
  created_at: string;
  bully_plus_active: boolean;
  bully_plus_expiration: string | null;
  insult_level: InsultLevel;
  notifications_enabled: boolean;
}

export type InsultLevel = 1 | 2 | 3 | 4;

export const INSULT_LEVEL_LABELS: Record<InsultLevel, string> = {
  1: 'Friendly',
  2: 'Tough Love',
  3: 'Savage',
  4: 'Nuclear',
};

export interface AuthState {
  user: UserProfile | null;
  session: { access_token: string; refresh_token: string } | null;
  loading: boolean;
  error: string | null;
}
