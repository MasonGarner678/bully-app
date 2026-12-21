-- Cross-account isolation for every user-owned table in public.
-- User A (permanent) and N (anonymous) must not be able to select/insert/update/delete
-- user B's rows; the anon role must see and change nothing user-owned.
-- Runs in one transaction and rolls back.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

------------------------------------------------------------------------------
-- Every public table has RLS enabled.
------------------------------------------------------------------------------
select is_empty(
  $$ select c.relname::text from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'every table in public has row level security enabled'
);

select ok(
  (select bool_and(c.relrowsecurity) from pg_class c
   where c.relnamespace = 'public'::regnamespace
     and c.relname = any (array['profiles','transactions','categories','subscriptions','streaks',
       'user_mode_state','workout_sessions','exercise_logs','pr_records','deadlines','study_content',
       'study_sessions','study_progress','shopping_items','notifications','push_tokens','ai_events',
       'ai_recommendations','bank_accounts','entitlements','groups','group_members','group_posts',
       'group_challenges','group_entries','workout_templates','exercises','subjects','topics']))
  and (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace
       and c.relname = any (array['profiles','transactions','categories','subscriptions','streaks',
       'user_mode_state','workout_sessions','exercise_logs','pr_records','deadlines','study_content',
       'study_sessions','study_progress','shopping_items','notifications','push_tokens','ai_events',
       'ai_recommendations','bank_accounts','entitlements','groups','group_members','group_posts',
       'group_challenges','group_entries','workout_templates','exercises','subjects','topics'])) = 29,
  'all 29 expected public tables exist and have relrowsecurity = true'
);

------------------------------------------------------------------------------
-- Fixtures.
------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '01a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't01-a@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '01b00000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated',
   't01-b@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '01c00000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated',
   null, '', now(), now(), now(), true, '{}', '{}');

create schema t01;
grant usage on schema t01 to anon, authenticated;

-- One insert template per user-owned table; %1$s is a quoted user id.
create table t01.owned (tbl text primary key, owner_col text not null, ins_sql text not null);
insert into t01.owned values
  ('profiles',           'id',            $$insert into public.profiles (id) values (%1$s)$$),
  ('user_mode_state',    'user_id',       $$insert into public.user_mode_state (user_id, mode_id) values (%1$s, 'gym')$$),
  ('streaks',            'user_id',       $$insert into public.streaks (user_id, mode_id) values (%1$s, 'gym')$$),
  ('notifications',      'user_id',       $$insert into public.notifications (user_id, body) values (%1$s, 'hi')$$),
  ('push_tokens',        'user_id',       $$insert into public.push_tokens (user_id, token, platform) values (%1$s, gen_random_uuid()::text, 'ios')$$),
  ('workout_templates',  'user_id',       $$insert into public.workout_templates (user_id, name, category) values (%1$s, 'Mine', 'push')$$),
  ('exercises',          'user_id',       $$insert into public.exercises (user_id, name) values (%1$s, 'Mine')$$),
  ('workout_sessions',   'user_id',       $$insert into public.workout_sessions (user_id, workout_name, outcome) values (%1$s, 'Push', 'completed')$$),
  ('exercise_logs',      'user_id',       $$insert into public.exercise_logs (user_id, exercise_key) values (%1$s, 'bench')$$),
  ('pr_records',         'user_id',       $$insert into public.pr_records (user_id, exercise_key) values (%1$s, 'bench')$$),
  ('categories',         'user_id',       $$insert into public.categories (id, user_id, name, slug, is_custom) values (gen_random_uuid()::text, %1$s, 'Mine', 'mine', true)$$),
  ('transactions',       'user_id',       $$insert into public.transactions (id, user_id, direction, amount, source, occurred_at) values (gen_random_uuid()::text, %1$s, 'expense', 1, 'manual', now())$$),
  ('shopping_items',     'user_id',       $$insert into public.shopping_items (user_id, title) values (%1$s, 'Milk')$$),
  ('subscriptions',      'user_id',       $$insert into public.subscriptions (user_id, scope, client_id, name) values (%1$s, 'finance', gen_random_uuid()::text, 'Gym')$$),
  ('bank_accounts',      'user_id',       $$insert into public.bank_accounts (user_id) values (%1$s)$$),
  ('subjects',           'user_id',       $$insert into public.subjects (user_id, name, slug) values (%1$s, 'Math', 'math')$$),
  ('topics',             'user_id',       $$insert into public.topics (user_id, name, slug) values (%1$s, 'Algebra', 'algebra')$$),
  ('study_content',      'user_id',       $$insert into public.study_content (id, user_id, subject, topic, mode, title) values (gen_random_uuid()::text, %1$s, 'm', 't', 'quiz', 'T')$$),
  ('study_sessions',     'user_id',       $$insert into public.study_sessions (user_id) values (%1$s)$$),
  ('study_progress',     'user_id',       $$insert into public.study_progress (user_id) values (%1$s)$$),
  ('deadlines',          'user_id',       $$insert into public.deadlines (user_id, title, due_at) values (%1$s, 'Essay', now())$$),
  ('groups',             'owner_user_id', $$insert into public.groups (owner_user_id, name) values (%1$s, 'Crew')$$),
  ('entitlements',       'user_id',       $$insert into public.entitlements (user_id, entitlement_key, active, source) values (%1$s, 'plus', true, 'revenuecat')$$),
  ('ai_events',          'user_id',       $$insert into public.ai_events (user_id, event_type) values (%1$s, 'insight')$$),
  ('ai_recommendations', 'user_id',       $$insert into public.ai_recommendations (user_id, recommendation_type) values (%1$s, 'tip')$$);
grant select on t01.owned to anon, authenticated;

-- Seed one row per table for A and B as postgres (profiles come from the auth trigger).
do $$
declare r record; u uuid;
begin
  for r in select * from t01.owned where tbl <> 'profiles' loop
    foreach u in array array['01a00000-0000-4000-8000-00000000000a', '01b00000-0000-4000-8000-00000000000b']::uuid[] loop
      execute format(r.ins_sql, quote_literal(u));
    end loop;
  end loop;
end $$;

select is(
  (select count(*)::int from public.profiles where id in ('01a00000-0000-4000-8000-00000000000a', '01b00000-0000-4000-8000-00000000000b', '01c00000-0000-4000-8000-00000000000c')),
  3, 'auth trigger created a profile for each synthetic user');

-- Runs as the current role: attempts to read/insert/update/delete `victim`'s rows everywhere.
create function t01.attack(victim uuid, who text) returns setof text language plpgsql as $f$
declare r record; n int;
begin
  for r in select * from t01.owned order by tbl loop
    execute format('select count(*) from public.%I where %I = $1', r.tbl, r.owner_col) into n using victim;
    return next is(n, 0, format('%s: %s cannot select another user''s rows', r.tbl, who));

    return next throws_ok(format(r.ins_sql, quote_literal(victim)), '42501', null,
      format('%s: %s cannot insert a row owned by another user', r.tbl, who));

    execute format('update public.%I set updated_at = now() where %I = $1', r.tbl, r.owner_col) using victim;
    get diagnostics n = row_count;
    return next is(n, 0, format('%s: %s cannot update another user''s rows', r.tbl, who));

    execute format('delete from public.%I where %I = $1', r.tbl, r.owner_col) using victim;
    get diagnostics n = row_count;
    return next is(n, 0, format('%s: %s cannot delete another user''s rows', r.tbl, who));
  end loop;
end $f$;

-- Positive control so the isolation checks are not vacuous: the caller sees its own rows.
create function t01.sees_own(me uuid, who text) returns setof text language plpgsql as $f$
declare r record; n int;
begin
  for r in select * from t01.owned order by tbl loop
    execute format('select count(*) from public.%I where %I = $1', r.tbl, r.owner_col) into n using me;
    return next is(n, 1, format('%s: %s can select its own row', r.tbl, who));
  end loop;
end $f$;

-- Runs `sql` and returns the affected/counted rows; a permission error (42501) counts as 0.
-- (Group policies call is_group_member(), which anon may not execute, so anon queries on
-- groups error with 42501 instead of returning no rows. Both outcomes are "denied".)
create function t01.rows_or_denied(sql text, is_count boolean) returns int language plpgsql as $f$
declare n int;
begin
  if is_count then
    execute sql into n;
  else
    execute sql;
    get diagnostics n = row_count;
  end if;
  return n;
exception when insufficient_privilege then
  return 0;
end $f$;

-- Anonymous-role check: no user-owned row is visible at all, and nothing can be written.
create function t01.anon_attack(victim uuid) returns setof text language plpgsql as $f$
declare r record;
begin
  for r in select * from t01.owned order by tbl loop
    return next is(t01.rows_or_denied(format('select count(*) from public.%I where %I is not null', r.tbl, r.owner_col), true),
      0, format('%s: anon role sees no user-owned rows', r.tbl));

    return next throws_ok(format(r.ins_sql, quote_literal(victim)), '42501', null,
      format('%s: anon role cannot insert', r.tbl));

    return next is(t01.rows_or_denied(format('update public.%I set updated_at = now() where %I = %L', r.tbl, r.owner_col, victim), false),
      0, format('%s: anon role cannot update', r.tbl));

    return next is(t01.rows_or_denied(format('delete from public.%I where %I = %L', r.tbl, r.owner_col, victim), false),
      0, format('%s: anon role cannot delete', r.tbl));
  end loop;
end $f$;

grant execute on all functions in schema t01 to anon, authenticated;

------------------------------------------------------------------------------
-- A (permanent) vs B.
------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"01a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);

select * from t01.sees_own('01a00000-0000-4000-8000-00000000000a', 'A');
select * from t01.attack('01b00000-0000-4000-8000-00000000000b', 'A');

------------------------------------------------------------------------------
-- N (anonymous user, authenticated role) vs B.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"01c00000-0000-4000-8000-00000000000c","role":"authenticated","is_anonymous":true}', true);
select * from t01.attack('01b00000-0000-4000-8000-00000000000b', 'anonymous N');

------------------------------------------------------------------------------
-- anon role (no session).
------------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select * from t01.anon_attack('01b00000-0000-4000-8000-00000000000b');
-- Pinned current behavior: anon reading groups errors instead of returning [] (still denied).
select throws_ok('select count(*) from public.groups', '42501', null,
  'pinned: anon select on groups raises 42501 (policy calls is_group_member, revoked from anon)');

------------------------------------------------------------------------------
-- B's data is untouched after all of the above.
------------------------------------------------------------------------------
reset role;
do $$ begin perform set_config('request.jwt.claims', '', true); end $$;

create function t01.victim_intact(victim uuid) returns setof text language plpgsql as $f$
declare r record; n int;
begin
  for r in select * from t01.owned order by tbl loop
    execute format('select count(*) from public.%I where %I = $1', r.tbl, r.owner_col) into n using victim;
    return next is(n, 1, format('%s: B still has exactly its one row', r.tbl));
  end loop;
end $f$;
select * from t01.victim_intact('01b00000-0000-4000-8000-00000000000b');

------------------------------------------------------------------------------
-- Pinned current behavior (hardening note, see report): RLS WITH CHECK only checks
-- user_id, and FK checks bypass RLS, so A can point its own row at B's row if it knows
-- B's id. Deleting B's parent row then cascades into A's row.
------------------------------------------------------------------------------
create table t01.b_ids as
  select (select id from public.workout_sessions where user_id = '01b00000-0000-4000-8000-00000000000b') as ws;
grant select on t01.b_ids to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"01a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok(
  $$insert into public.exercise_logs (id, user_id, workout_session_id, exercise_key)
    select '01e00000-0000-4000-8000-000000000001', '01a00000-0000-4000-8000-00000000000a', ws, 'bench' from t01.b_ids$$,
  'pinned: A can reference B''s workout_session_id from its own exercise_log (cross-tenant FK)');
reset role;
delete from public.workout_sessions where user_id = '01b00000-0000-4000-8000-00000000000b';
select is((select count(*)::int from public.exercise_logs where id = '01e00000-0000-4000-8000-000000000001'), 0,
  'pinned: B deleting its workout session cascades into A''s exercise_log');

select * from finish();
rollback;
