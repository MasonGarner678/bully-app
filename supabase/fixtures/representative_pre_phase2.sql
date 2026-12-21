-- Synthetic "existing production-like" data written against the FOUNDATION schema only
-- (20260417_foundation_lock.sql), used to test upgrading with the Phase 2/3 migrations.
-- All accounts and amounts are fake.
begin;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        created_at, updated_at, last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'alice@test.local', '', now() - interval '90 days', now() - interval '90 days', now(), now() - interval '1 day', false,
   '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'bob@test.local', '', now() - interval '60 days', now() - interval '60 days', now(), now() - interval '2 days', false,
   '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'cccccccc-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
   null, '', null, now() - interval '45 days', now(), now() - interval '45 days', true, '{}', '{}');

-- Finance: custom category, manual + bank transactions, a legacy finance subscription with no
-- client id, a Plus subscription row and entitlement written by an old client.
insert into public.categories (id, user_id, name, slug, kind, is_custom)
values ('cat-alice-coffee', 'aaaaaaaa-0000-4000-8000-000000000001', 'Coffee', 'coffee', 'expense', true);

insert into public.transactions (id, user_id, category_id, direction, amount, description, source, occurred_at)
values
  ('tx-alice-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'cat-alice-coffee', 'expense', 4.50, 'Latte', 'manual', now() - interval '3 days'),
  ('tx-alice-2', 'aaaaaaaa-0000-4000-8000-000000000001', null, 'income', 2000, 'Paycheck', 'manual', now() - interval '10 days'),
  ('tx-alice-bank-1', 'aaaaaaaa-0000-4000-8000-000000000001', null, 'expense', 61.20, 'GROCER', 'bank', now() - interval '5 days'),
  ('tx-bob-1', 'bbbbbbbb-0000-4000-8000-000000000002', null, 'expense', 12.00, 'Lunch', 'manual', now() - interval '1 day'),
  ('tx-anon-1', 'cccccccc-0000-4000-8000-000000000003', null, 'expense', 3.00, 'Snack', 'manual', now() - interval '44 days');

insert into public.subscriptions (user_id, scope, name, monthly_amount, status)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'finance', 'Streaming', 15.99, 'active');
insert into public.subscriptions (user_id, scope, provider, plan, status, current_period_end)
values ('bbbbbbbb-0000-4000-8000-000000000002', 'plus', 'stripe', 'monthly', 'active', now() + interval '20 days');
insert into public.entitlements (user_id, entitlement_key, active, source)
values ('bbbbbbbb-0000-4000-8000-000000000002', 'plus', true, 'client');

insert into public.bank_accounts (user_id, provider, institution_name, mask, status)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'plaid', 'Test Bank', '0001', 'active');

-- Groups: Alice owns a group Bob is in (foundation had no owner trigger: clients inserted both rows).
insert into public.groups (id, owner_user_id, name)
values ('99999999-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Gym crew');
insert into public.group_members (group_id, user_id, role)
values ('99999999-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'owner'),
       ('99999999-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'member');
insert into public.group_posts (group_id, user_id, body)
values ('99999999-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'Leg day done');

-- Other feature data.
insert into public.streaks (user_id, mode_id, current_streak, longest_streak, last_completed_date)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'gym', 5, 12, current_date - 1);
insert into public.deadlines (user_id, title, due_at)
values ('cccccccc-0000-4000-8000-000000000003', 'Essay', now() + interval '7 days');
insert into public.workout_sessions (user_id, workout_id, workout_name, outcome)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'push-a', 'Push A', 'completed');
insert into public.ai_events (user_id, event_type) values ('aaaaaaaa-0000-4000-8000-000000000001', 'insight');

commit;
