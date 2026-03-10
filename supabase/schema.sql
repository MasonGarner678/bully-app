-- Bully App — Alpha Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension if not already
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users (extends Supabase auth; sync via trigger or Edge Function)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  bully_plus_active BOOLEAN NOT NULL DEFAULT FALSE,
  bully_plus_expiration TIMESTAMPTZ,
  insult_level INTEGER NOT NULL DEFAULT 1 CHECK (insult_level BETWEEN 1 AND 4),
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE
);

-- Optional: auto-create profile on signup (so app doesn't have to)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, phone)
  VALUES (NEW.id, NEW.email, NEW.phone)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own row" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own row" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own row" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- User Modes
CREATE TABLE IF NOT EXISTS public.user_modes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mode_type TEXT NOT NULL CHECK (mode_type IN ('student', 'gym', 'finance')),
  UNIQUE(user_id, mode_type)
);

ALTER TABLE public.user_modes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User modes by user" ON public.user_modes
  FOR ALL USING (auth.uid() = user_id);

-- Study Sessions
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  session_date DATE NOT NULL
);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Study sessions by user" ON public.study_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Workouts
CREATE TABLE IF NOT EXISTS public.workouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  workout_name TEXT NOT NULL,
  notes TEXT,
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  workout_date DATE NOT NULL
);

ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workouts by user" ON public.workouts
  FOR ALL USING (auth.uid() = user_id);

-- Finance Logs
CREATE TABLE IF NOT EXISTS public.finance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount_saved DECIMAL(12, 2) NOT NULL,
  weekly_goal DECIMAL(12, 2) NOT NULL,
  entry_date DATE NOT NULL
);

ALTER TABLE public.finance_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Finance logs by user" ON public.finance_logs
  FOR ALL USING (auth.uid() = user_id);

-- Streaks (student + gym only)
CREATE TABLE IF NOT EXISTS public.streaks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mode_type TEXT NOT NULL CHECK (mode_type IN ('student', 'gym')),
  current_streak INTEGER NOT NULL DEFAULT 0,
  last_completed_date DATE,
  UNIQUE(user_id, mode_type)
);

ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Streaks by user" ON public.streaks
  FOR ALL USING (auth.uid() = user_id);

-- Insults (prewritten)
CREATE TABLE IF NOT EXISTS public.insults (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  insult_text TEXT NOT NULL,
  intensity_level INTEGER NOT NULL CHECK (intensity_level BETWEEN 1 AND 4),
  mode_type TEXT CHECK (mode_type IS NULL OR mode_type IN ('student', 'gym', 'finance'))
);

ALTER TABLE public.insults ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Insults readable by authenticated users" ON public.insults
  FOR SELECT TO authenticated USING (true);

-- Notifications (log of sent)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Notifications by user" ON public.notifications
  FOR ALL USING (auth.uid() = user_id);

-- Seed sample insults (optional; add more via app or SQL)
INSERT INTO public.insults (insult_text, intensity_level, mode_type) VALUES
  ('You showed up. I''m almost proud.', 1, NULL),
  ('One session. Baby steps, but steps.', 1, NULL),
  ('Did you just... do the thing? Nice.', 1, NULL),
  ('You could have skipped. You didn''t. Respect.', 2, NULL),
  ('Finally. I was starting to worry you forgot you had goals.', 2, NULL),
  ('One more day of not being a couch potato. Keep it up.', 2, NULL),
  ('Look at you, actually doing it. Who are you?', 3, NULL),
  ('I didn''t think you had it in you. Prove me wrong again tomorrow.', 3, NULL),
  ('The bar was on the floor and you still cleared it. Tomorrow: raise it.', 3, NULL),
  ('You actually did it. I have no witty insult. Just do it again tomorrow.', 4, NULL)
ON CONFLICT DO NOTHING;
