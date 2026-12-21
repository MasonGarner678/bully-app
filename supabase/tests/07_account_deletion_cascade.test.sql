-- Deleting an auth user removes every row they own in public and leaves other users' rows,
-- except the documented group-owner cascade (deleting a group owner deletes the group,
-- including other members' memberships, posts, challenges and entries). Pinned here.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- X will be deleted, Y stays.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '07a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't07-x@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '07b00000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated',
   't07-y@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}');

create schema t07;

-- Every (table, column) in public that references auth.users or public.profiles.
create table t07.user_refs as
select cl.relname::text as tbl, a.attname::text as col
from pg_constraint con
join pg_class cl on cl.oid = con.conrelid
join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
where con.contype = 'f'
  and cl.relnamespace = 'public'::regnamespace
  and con.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
group by 1, 2;

select ok((select count(distinct tbl) from t07.user_refs) >= 29,
  'every public table has a FK to auth.users/profiles (found ' || (select count(distinct tbl) from t07.user_refs) || ' tables)');
select is_empty(
  $$ select cl.relname::text || '.' || a.attname from pg_constraint con
     join pg_class cl on cl.oid = con.conrelid
     join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
     where con.contype = 'f' and cl.relnamespace = 'public'::regnamespace
       and con.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
       and con.confdeltype <> 'c' $$,
  'every FK to auth.users/profiles is ON DELETE CASCADE');

-- Rows for X and Y in every user-owned table.
create function t07.seed(u uuid, tag text) returns void language plpgsql as $f$
declare
  ws uuid := gen_random_uuid(); ex uuid := gen_random_uuid(); sj uuid := gen_random_uuid(); tp uuid := gen_random_uuid();
begin
  insert into public.user_mode_state (user_id, mode_id) values (u, 'gym');
  insert into public.streaks (user_id, mode_id) values (u, 'gym');
  insert into public.notifications (user_id, body) values (u, 'hi');
  insert into public.push_tokens (user_id, token, platform) values (u, 'tok-' || tag, 'ios');
  insert into public.workout_templates (user_id, name, category) values (u, 'T', 'push');
  insert into public.exercises (id, user_id, name) values (ex, u, 'E');
  insert into public.workout_sessions (id, user_id, workout_name, outcome) values (ws, u, 'W', 'completed');
  insert into public.exercise_logs (user_id, workout_session_id, exercise_id, exercise_key) values (u, ws, ex, 'bench');
  insert into public.pr_records (user_id, exercise_id, exercise_key) values (u, ex, 'bench');
  insert into public.categories (id, user_id, name, slug, is_custom) values ('t07-cat-' || tag, u, 'C', 'c', true);
  insert into public.transactions (id, user_id, category_id, direction, amount, source, occurred_at) values
    ('t07-tx-' || tag, u, 't07-cat-' || tag, 'expense', 1, 'manual', now()),
    ('t07-bank-' || tag, u, null, 'expense', 1, 'bank', now());
  insert into public.shopping_items (user_id, title, category_id) values (u, 'Milk', 't07-cat-' || tag);
  insert into public.subscriptions (user_id, scope, client_id, name) values (u, 'finance', 'fin-' || tag, 'S');
  insert into public.subscriptions (user_id, scope, client_id, provider, status) values (u, 'plus', 'revenuecat-' || tag, 'revenuecat', 'active');
  insert into public.bank_accounts (user_id) values (u);
  insert into public.subjects (id, user_id, name, slug) values (sj, u, 'S', 's');
  insert into public.topics (id, user_id, subject_id, name, slug) values (tp, u, sj, 'T', 't');
  insert into public.study_content (id, user_id, subject, topic, mode, title) values ('t07-sc-' || tag, u, 's', 't', 'quiz', 'T');
  insert into public.study_sessions (user_id, subject_id, topic_id) values (u, sj, tp);
  insert into public.study_progress (user_id, subject_id, topic_id) values (u, sj, tp);
  insert into public.deadlines (user_id, title, due_at) values (u, 'D', now());
  insert into public.entitlements (user_id, entitlement_key, active, source) values (u, 'plus', true, 'revenuecat');
  insert into public.ai_events (user_id, event_type) values (u, 'e');
  insert into public.ai_recommendations (user_id, recommendation_type) values (u, 'r');
end $f$;
select t07.seed('07a00000-0000-4000-8000-00000000000a', 'x');
select t07.seed('07b00000-0000-4000-8000-00000000000b', 'y');

-- Groups: GX owned by X with Y as a member (Y posts/challenges/entries there);
-- GY owned by Y with X as a member (X posts/challenges/entries there).
insert into public.groups (id, owner_user_id, name) values
  ('07900000-0000-4000-8000-00000000000a', '07a00000-0000-4000-8000-00000000000a', 'GX'),
  ('07900000-0000-4000-8000-00000000000b', '07b00000-0000-4000-8000-00000000000b', 'GY');
insert into public.group_members (group_id, user_id, role) values
  ('07900000-0000-4000-8000-00000000000a', '07b00000-0000-4000-8000-00000000000b', 'member'),
  ('07900000-0000-4000-8000-00000000000b', '07a00000-0000-4000-8000-00000000000a', 'member');
insert into public.group_posts (group_id, user_id, body) values
  ('07900000-0000-4000-8000-00000000000a', '07a00000-0000-4000-8000-00000000000a', 'X in GX'),
  ('07900000-0000-4000-8000-00000000000a', '07b00000-0000-4000-8000-00000000000b', 'Y in GX'),
  ('07900000-0000-4000-8000-00000000000b', '07a00000-0000-4000-8000-00000000000a', 'X in GY'),
  ('07900000-0000-4000-8000-00000000000b', '07b00000-0000-4000-8000-00000000000b', 'Y in GY');
insert into public.group_challenges (id, group_id, title, created_by) values
  ('07920000-0000-4000-8000-0000000000a1', '07900000-0000-4000-8000-00000000000a', 'X chal in GX', '07a00000-0000-4000-8000-00000000000a'),
  ('07920000-0000-4000-8000-0000000000b1', '07900000-0000-4000-8000-00000000000b', 'Y chal in GY', '07b00000-0000-4000-8000-00000000000b'),
  ('07920000-0000-4000-8000-0000000000b2', '07900000-0000-4000-8000-00000000000b', 'X chal in GY', '07a00000-0000-4000-8000-00000000000a');
insert into public.group_entries (challenge_id, group_id, user_id, value) values
  ('07920000-0000-4000-8000-0000000000a1', '07900000-0000-4000-8000-00000000000a', '07b00000-0000-4000-8000-00000000000b', 1),
  ('07920000-0000-4000-8000-0000000000b1', '07900000-0000-4000-8000-00000000000b', '07a00000-0000-4000-8000-00000000000a', 1),
  ('07920000-0000-4000-8000-0000000000b1', '07900000-0000-4000-8000-00000000000b', '07b00000-0000-4000-8000-00000000000b', 1);

-- Every referencing column has at least one X row before the delete (so the test is not vacuous).
create function t07.counts(u uuid) returns table (tbl text, col text, n bigint) language plpgsql as $f$
declare r record; c bigint;
begin
  for r in select * from t07.user_refs order by 1, 2 loop
    execute format('select count(*) from public.%I where %I = $1', r.tbl, r.col) into c using u;
    tbl := r.tbl; col := r.col; n := c;
    return next;
  end loop;
end $f$;

select is_empty($$ select tbl || '.' || col from t07.counts('07a00000-0000-4000-8000-00000000000a') where n = 0 $$,
  'before delete: X has rows in every user-referencing column');
create temporary table t07_y_before as select * from t07.counts('07b00000-0000-4000-8000-00000000000b');

------------------------------------------------------------------------------
-- Delete X.
------------------------------------------------------------------------------
select lives_ok($$delete from auth.users where id = '07a00000-0000-4000-8000-00000000000a'$$, 'deleting the auth user succeeds');

select is_empty($$ select tbl || '.' || col || ' = ' || n from t07.counts('07a00000-0000-4000-8000-00000000000a') where n <> 0 $$,
  'after delete: X has no rows left in any user-referencing column');
select is((select count(*)::int from public.profiles where id = '07a00000-0000-4000-8000-00000000000a'), 0, 'X profile deleted');
select is((select count(*)::int from public.groups where id = '07900000-0000-4000-8000-00000000000a'), 0, 'X''s group GX deleted');

-- Y's own rows survive, except what lived inside X's group (pinned group-owner cascade).
select results_eq(
  $$ select b.tbl, b.col, b.n - coalesce(case b.tbl || '.' || b.col
         when 'group_members.user_id' then 1   -- Y's membership of GX
         when 'group_posts.user_id' then 1     -- Y's post in GX
         when 'group_entries.user_id' then 1   -- Y's entry on X's challenge in GX
         end, 0)
     from t07_y_before b order by 1, 2 $$,
  $$ select tbl, col, n from t07.counts('07b00000-0000-4000-8000-00000000000b') order by 1, 2 $$,
  'Y keeps all rows except its membership/post/entry inside X''s deleted group');

select results_eq(
  $$ select body from public.group_posts where group_id = '07900000-0000-4000-8000-00000000000b' order by body $$,
  $$ values ('Y in GY'::text) $$, 'Y''s group keeps Y''s post; X''s post there is gone');
select results_eq(
  $$ select title from public.group_challenges where group_id = '07900000-0000-4000-8000-00000000000b' order by title $$,
  $$ values ('Y chal in GY'::text) $$, 'Y''s group keeps Y''s challenge; X''s challenge there is gone');
select is((select count(*)::int from public.group_entries where group_id = '07900000-0000-4000-8000-00000000000b'), 1,
  'Y''s group keeps Y''s entry; X''s entry there is gone');
select is((select count(*)::int from public.group_posts where body = 'Y in GX'), 0,
  'pinned: Y''s post inside X''s group is deleted with the group (group-owner cascade)');

select * from finish();
rollback;
