create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    display_name,
    username,
    bully_intensity,
    appearance_preference,
    notifications_enabled
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, ''), '@', 1)),
    'medium',
    'dark',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  username text,
  avatar_uri text,
  bully_intensity text not null default 'medium' check (bully_intensity in ('light', 'medium', 'ruthless')),
  appearance_preference text not null default 'dark' check (appearance_preference in ('light', 'dark')),
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.handle_new_profile();

create table if not exists public.user_mode_state (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_id text not null check (mode_id in ('gym', 'money', 'school', 'student', 'group', 'plus', 'discipline', 'confidence', 'finance')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, mode_id)
);

create table if not exists public.streaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_id text not null,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_completed_date date,
  group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, mode_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Bully',
  body text not null,
  kind text not null default 'system',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null,
  platform text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, token)
);

create table if not exists public.workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  focus text,
  exercises_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  category text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text,
  workout_name text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  outcome text not null check (outcome in ('completed', 'abandoned')),
  duration_sec integer not null default 0,
  volume numeric(12,2) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_session_id uuid references public.workout_sessions(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_key text not null,
  performed_at timestamptz not null default now(),
  weight numeric(10,2),
  reps integer,
  sets integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pr_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_key text not null,
  last_weight numeric(10,2),
  last_reps integer,
  best_weight numeric(10,2),
  best_reps integer,
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_key)
);

create table if not exists public.categories (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  kind text not null default 'expense',
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id text references public.categories(id) on delete set null,
  direction text not null check (direction in ('expense', 'income')),
  amount numeric(12,2) not null,
  description text,
  merchant text,
  source text not null default 'manual' check (source in ('manual', 'bank')),
  external_id text,
  expense_tag text check (expense_tag is null or expense_tag in ('need', 'want', 'impulse')),
  occurred_at timestamptz not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  status text not null default 'pending' check (status in ('pending', 'bought', 'skipped')),
  estimated_amount numeric(12,2),
  category_id text references public.categories(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null check (scope in ('finance', 'plus')),
  name text,
  monthly_amount numeric(12,2),
  next_charge_at timestamptz,
  provider text,
  plan text,
  status text not null default 'active',
  current_period_end timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'plaid',
  institution_name text,
  mask text,
  external_account_id text,
  status text not null default 'linked',
  last_synced_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_content (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic text not null,
  mode text not null,
  title text not null,
  summary text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  method_id text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes integer not null default 25,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  progress numeric(5,2) not null default 0,
  last_studied_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create table if not exists public.deadlines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_at timestamptz not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table if not exists public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.group_challenges(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  value numeric(12,2),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entitlement_key text not null,
  active boolean not null default false,
  source text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entitlement_key)
);

create table if not exists public.ai_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_id text,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_id text,
  recommendation_type text not null,
  payload jsonb not null default '{}'::jsonb,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_mode_state_user_mode on public.user_mode_state (user_id, mode_id);
create index if not exists idx_streaks_user_mode on public.streaks (user_id, mode_id);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);
create index if not exists idx_push_tokens_user_platform on public.push_tokens (user_id, platform);
create index if not exists idx_workout_sessions_user_started on public.workout_sessions (user_id, started_at desc);
create index if not exists idx_exercise_logs_user_exercise_performed on public.exercise_logs (user_id, exercise_id, performed_at desc);
create index if not exists idx_transactions_user_occurred on public.transactions (user_id, occurred_at desc);
create index if not exists idx_shopping_items_user_status on public.shopping_items (user_id, status);
create index if not exists idx_study_sessions_user_started on public.study_sessions (user_id, started_at desc);
create index if not exists idx_deadlines_user_due on public.deadlines (user_id, due_at);
create index if not exists idx_group_posts_group_created on public.group_posts (group_id, created_at desc);
create index if not exists idx_group_members_user_group on public.group_members (user_id, group_id);
create index if not exists idx_group_entries_challenge_user on public.group_entries (challenge_id, user_id);
create index if not exists idx_ai_events_user_created on public.ai_events (user_id, created_at desc);
create index if not exists idx_ai_recommendations_user_created on public.ai_recommendations (user_id, created_at desc);

create or replace function public.is_group_member(target_group_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = auth.uid()
  );
$$;

alter table public.profiles enable row level security;
alter table public.user_mode_state enable row level security;
alter table public.streaks enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;
alter table public.workout_templates enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.pr_records enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.shopping_items enable row level security;
alter table public.subscriptions enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.study_content enable row level security;
alter table public.study_sessions enable row level security;
alter table public.study_progress enable row level security;
alter table public.deadlines enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_posts enable row level security;
alter table public.group_challenges enable row level security;
alter table public.group_entries enable row level security;
alter table public.entitlements enable row level security;
alter table public.ai_events enable row level security;
alter table public.ai_recommendations enable row level security;

drop policy if exists "profiles_self" on public.profiles;
create policy "profiles_self" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "user_mode_state_self" on public.user_mode_state;
create policy "user_mode_state_self" on public.user_mode_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "streaks_self" on public.streaks;
create policy "streaks_self" on public.streaks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "notifications_self" on public.notifications;
create policy "notifications_self" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "push_tokens_self" on public.push_tokens;
create policy "push_tokens_self" on public.push_tokens for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_templates_owner_or_system" on public.workout_templates;
create policy "workout_templates_owner_or_system" on public.workout_templates
for all using (auth.uid() = user_id or user_id is null)
with check (auth.uid() = user_id);

drop policy if exists "exercises_owner_or_system" on public.exercises;
create policy "exercises_owner_or_system" on public.exercises
for all using (auth.uid() = user_id or user_id is null)
with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_self" on public.workout_sessions;
create policy "workout_sessions_self" on public.workout_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "exercise_logs_self" on public.exercise_logs;
create policy "exercise_logs_self" on public.exercise_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "pr_records_self" on public.pr_records;
create policy "pr_records_self" on public.pr_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "categories_owner_or_system" on public.categories;
create policy "categories_owner_or_system" on public.categories
for all using (auth.uid() = user_id or user_id is null)
with check (auth.uid() = user_id);

drop policy if exists "transactions_self" on public.transactions;
create policy "transactions_self" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "shopping_items_self" on public.shopping_items;
create policy "shopping_items_self" on public.shopping_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "subscriptions_self" on public.subscriptions;
create policy "subscriptions_self" on public.subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "bank_accounts_self" on public.bank_accounts;
create policy "bank_accounts_self" on public.bank_accounts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "subjects_owner_or_system" on public.subjects;
create policy "subjects_owner_or_system" on public.subjects
for all using (auth.uid() = user_id or user_id is null)
with check (auth.uid() = user_id);

drop policy if exists "topics_owner_or_system" on public.topics;
create policy "topics_owner_or_system" on public.topics
for all using (auth.uid() = user_id or user_id is null)
with check (auth.uid() = user_id);

drop policy if exists "study_content_self" on public.study_content;
create policy "study_content_self" on public.study_content for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "study_sessions_self" on public.study_sessions;
create policy "study_sessions_self" on public.study_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "study_progress_self" on public.study_progress;
create policy "study_progress_self" on public.study_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "deadlines_self" on public.deadlines;
create policy "deadlines_self" on public.deadlines for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "groups_member_visible" on public.groups;
create policy "groups_member_visible" on public.groups
for select using (owner_user_id = auth.uid() or public.is_group_member(id));

drop policy if exists "groups_owner_manage" on public.groups;
create policy "groups_owner_manage" on public.groups
for all using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

drop policy if exists "group_members_member_visible" on public.group_members;
create policy "group_members_member_visible" on public.group_members
for select using (auth.uid() = user_id or public.is_group_member(group_id));

drop policy if exists "group_members_self_join" on public.group_members;
create policy "group_members_self_join" on public.group_members
for insert with check (auth.uid() = user_id);

drop policy if exists "group_members_self_leave" on public.group_members;
create policy "group_members_self_leave" on public.group_members
for delete using (auth.uid() = user_id);

drop policy if exists "group_posts_member_access" on public.group_posts;
create policy "group_posts_member_access" on public.group_posts
for all using (public.is_group_member(group_id))
with check (public.is_group_member(group_id) and auth.uid() = user_id);

drop policy if exists "group_challenges_member_access" on public.group_challenges;
create policy "group_challenges_member_access" on public.group_challenges
for all using (public.is_group_member(group_id))
with check (public.is_group_member(group_id) and auth.uid() = created_by);

drop policy if exists "group_entries_member_access" on public.group_entries;
create policy "group_entries_member_access" on public.group_entries
for all using (public.is_group_member(group_id))
with check (public.is_group_member(group_id) and auth.uid() = user_id);

drop policy if exists "entitlements_self" on public.entitlements;
create policy "entitlements_self" on public.entitlements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ai_events_self" on public.ai_events;
create policy "ai_events_self" on public.ai_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ai_recommendations_self" on public.ai_recommendations;
create policy "ai_recommendations_self" on public.ai_recommendations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
drop trigger if exists set_user_mode_state_updated_at on public.user_mode_state;
create trigger set_user_mode_state_updated_at before update on public.user_mode_state for each row execute procedure public.set_updated_at();
drop trigger if exists set_streaks_updated_at on public.streaks;
create trigger set_streaks_updated_at before update on public.streaks for each row execute procedure public.set_updated_at();
drop trigger if exists set_notifications_updated_at on public.notifications;
create trigger set_notifications_updated_at before update on public.notifications for each row execute procedure public.set_updated_at();
drop trigger if exists set_push_tokens_updated_at on public.push_tokens;
create trigger set_push_tokens_updated_at before update on public.push_tokens for each row execute procedure public.set_updated_at();
drop trigger if exists set_workout_templates_updated_at on public.workout_templates;
create trigger set_workout_templates_updated_at before update on public.workout_templates for each row execute procedure public.set_updated_at();
drop trigger if exists set_exercises_updated_at on public.exercises;
create trigger set_exercises_updated_at before update on public.exercises for each row execute procedure public.set_updated_at();
drop trigger if exists set_workout_sessions_updated_at on public.workout_sessions;
create trigger set_workout_sessions_updated_at before update on public.workout_sessions for each row execute procedure public.set_updated_at();
drop trigger if exists set_exercise_logs_updated_at on public.exercise_logs;
create trigger set_exercise_logs_updated_at before update on public.exercise_logs for each row execute procedure public.set_updated_at();
drop trigger if exists set_pr_records_updated_at on public.pr_records;
create trigger set_pr_records_updated_at before update on public.pr_records for each row execute procedure public.set_updated_at();
drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at before update on public.categories for each row execute procedure public.set_updated_at();
drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at before update on public.transactions for each row execute procedure public.set_updated_at();
drop trigger if exists set_shopping_items_updated_at on public.shopping_items;
create trigger set_shopping_items_updated_at before update on public.shopping_items for each row execute procedure public.set_updated_at();
drop trigger if exists set_subscriptions_updated_at on public.subscriptions;
create trigger set_subscriptions_updated_at before update on public.subscriptions for each row execute procedure public.set_updated_at();
drop trigger if exists set_bank_accounts_updated_at on public.bank_accounts;
create trigger set_bank_accounts_updated_at before update on public.bank_accounts for each row execute procedure public.set_updated_at();
drop trigger if exists set_subjects_updated_at on public.subjects;
create trigger set_subjects_updated_at before update on public.subjects for each row execute procedure public.set_updated_at();
drop trigger if exists set_topics_updated_at on public.topics;
create trigger set_topics_updated_at before update on public.topics for each row execute procedure public.set_updated_at();
drop trigger if exists set_study_content_updated_at on public.study_content;
create trigger set_study_content_updated_at before update on public.study_content for each row execute procedure public.set_updated_at();
drop trigger if exists set_study_sessions_updated_at on public.study_sessions;
create trigger set_study_sessions_updated_at before update on public.study_sessions for each row execute procedure public.set_updated_at();
drop trigger if exists set_study_progress_updated_at on public.study_progress;
create trigger set_study_progress_updated_at before update on public.study_progress for each row execute procedure public.set_updated_at();
drop trigger if exists set_deadlines_updated_at on public.deadlines;
create trigger set_deadlines_updated_at before update on public.deadlines for each row execute procedure public.set_updated_at();
drop trigger if exists set_groups_updated_at on public.groups;
create trigger set_groups_updated_at before update on public.groups for each row execute procedure public.set_updated_at();
drop trigger if exists set_group_members_updated_at on public.group_members;
create trigger set_group_members_updated_at before update on public.group_members for each row execute procedure public.set_updated_at();
drop trigger if exists set_group_posts_updated_at on public.group_posts;
create trigger set_group_posts_updated_at before update on public.group_posts for each row execute procedure public.set_updated_at();
drop trigger if exists set_group_challenges_updated_at on public.group_challenges;
create trigger set_group_challenges_updated_at before update on public.group_challenges for each row execute procedure public.set_updated_at();
drop trigger if exists set_group_entries_updated_at on public.group_entries;
create trigger set_group_entries_updated_at before update on public.group_entries for each row execute procedure public.set_updated_at();
drop trigger if exists set_entitlements_updated_at on public.entitlements;
create trigger set_entitlements_updated_at before update on public.entitlements for each row execute procedure public.set_updated_at();
drop trigger if exists set_ai_events_updated_at on public.ai_events;
create trigger set_ai_events_updated_at before update on public.ai_events for each row execute procedure public.set_updated_at();
drop trigger if exists set_ai_recommendations_updated_at on public.ai_recommendations;
create trigger set_ai_recommendations_updated_at before update on public.ai_recommendations for each row execute procedure public.set_updated_at();
