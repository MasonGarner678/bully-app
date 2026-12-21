-- Server-owned data: clients may read their own rows but never write entitlements,
-- plus-scope subscriptions, bank_accounts or ai_recommendations. ai_events is append-only.
-- System rows (user_id is null) are readable but not writable.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '02a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't02-a@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '02c00000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated',
   null, '', now(), now(), now(), true, '{}', '{}');

-- Server-written rows for A (as postgres).
insert into public.entitlements (id, user_id, entitlement_key, active, source)
values ('02e00000-0000-4000-8000-000000000001', '02a00000-0000-4000-8000-00000000000a', 'plus', false, 'revenuecat');
insert into public.subscriptions (id, user_id, scope, client_id, provider, plan, status)
values ('02500000-0000-4000-8000-000000000001', '02a00000-0000-4000-8000-00000000000a', 'plus', 'revenuecat-02a', 'revenuecat', 'monthly', 'expired');
insert into public.subscriptions (id, user_id, scope, client_id, name, monthly_amount)
values ('02500000-0000-4000-8000-000000000002', '02a00000-0000-4000-8000-00000000000a', 'finance', 'fin-1', 'Gym', 30);
insert into public.bank_accounts (id, user_id, institution_name, status)
values ('02ba0000-0000-4000-8000-000000000001', '02a00000-0000-4000-8000-00000000000a', 'Test Bank', 'linked');
insert into public.ai_recommendations (id, user_id, recommendation_type)
values ('02a10000-0000-4000-8000-000000000001', '02a00000-0000-4000-8000-00000000000a', 'tip');
insert into public.ai_events (id, user_id, event_type)
values ('02a20000-0000-4000-8000-000000000001', '02a00000-0000-4000-8000-00000000000a', 'insight');

-- System rows (categories are seeded by migration: 'food').
insert into public.exercises (id, user_id, name) values ('02e10000-0000-4000-8000-000000000001', null, 'Bench press');
insert into public.workout_templates (id, user_id, name, category) values ('02e20000-0000-4000-8000-000000000001', null, 'Push A', 'push');
insert into public.subjects (id, user_id, name, slug) values ('02e30000-0000-4000-8000-000000000001', null, 'Math', 'math');
insert into public.topics (id, user_id, subject_id, name, slug) values ('02e40000-0000-4000-8000-000000000001', null, '02e30000-0000-4000-8000-000000000001', 'Algebra', 'algebra');

create schema t02;
grant usage on schema t02 to anon, authenticated;
create function t02.affected(sql text) returns int language plpgsql as $f$
declare n int;
begin
  execute sql;
  get diagnostics n = row_count;
  return n;
end $f$;
grant execute on all functions in schema t02 to anon, authenticated;

------------------------------------------------------------------------------
-- As A (permanent user).
------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"02a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);

-- entitlements
select is((select count(*)::int from public.entitlements), 1, 'entitlements: A can read own row');
select throws_ok($$insert into public.entitlements (user_id, entitlement_key, active) values ('02a00000-0000-4000-8000-00000000000a', 'plus2', true)$$,
  '42501', null, 'entitlements: A cannot insert own entitlement');
select is(t02.affected($$update public.entitlements set active = true where user_id = '02a00000-0000-4000-8000-00000000000a'$$), 0,
  'entitlements: A cannot update (self-grant Plus)');
select is(t02.affected($$delete from public.entitlements where user_id = '02a00000-0000-4000-8000-00000000000a'$$), 0,
  'entitlements: A cannot delete');
select throws_ok($$insert into public.entitlements (user_id, entitlement_key, active) values ('02a00000-0000-4000-8000-00000000000a', 'plus', true)
                   on conflict (user_id, entitlement_key) do update set active = true$$,
  '42501', null, 'entitlements: A cannot upsert');

-- subscriptions (plus scope)
select is((select count(*)::int from public.subscriptions), 2, 'subscriptions: A reads both own rows (plus + finance)');
select throws_ok($$insert into public.subscriptions (user_id, scope, client_id, status) values ('02a00000-0000-4000-8000-00000000000a', 'plus', 'x', 'active')$$,
  '42501', null, 'subscriptions: A cannot insert scope plus');
select is(t02.affected($$update public.subscriptions set status = 'active' where scope = 'plus'$$), 0,
  'subscriptions: A cannot update own plus row');
select is(t02.affected($$delete from public.subscriptions where scope = 'plus'$$), 0,
  'subscriptions: A cannot delete own plus row');
select throws_ok($$update public.subscriptions set scope = 'plus', status = 'active' where id = '02500000-0000-4000-8000-000000000002'$$,
  '42501', null, 'subscriptions: A cannot relabel a finance row as plus');
select lives_ok($$insert into public.subscriptions (user_id, scope, client_id, name) values ('02a00000-0000-4000-8000-00000000000a', 'finance', 'fin-2', 'Netflix')$$,
  'subscriptions: A can insert own finance row (control)');
select is(t02.affected($$update public.subscriptions set monthly_amount = 31 where id = '02500000-0000-4000-8000-000000000002'$$), 1,
  'subscriptions: A can update own finance row (control)');

-- bank_accounts
select is((select count(*)::int from public.bank_accounts), 1, 'bank_accounts: permanent A can read own row');
select throws_ok($$insert into public.bank_accounts (user_id) values ('02a00000-0000-4000-8000-00000000000a')$$,
  '42501', null, 'bank_accounts: A cannot insert');
select is(t02.affected($$update public.bank_accounts set status = 'hacked'$$), 0, 'bank_accounts: A cannot update');
select is(t02.affected($$delete from public.bank_accounts$$), 0, 'bank_accounts: A cannot delete');

-- ai_recommendations
select is((select count(*)::int from public.ai_recommendations), 1, 'ai_recommendations: A can read own row');
select throws_ok($$insert into public.ai_recommendations (user_id, recommendation_type) values ('02a00000-0000-4000-8000-00000000000a', 'tip')$$,
  '42501', null, 'ai_recommendations: A cannot insert');
select is(t02.affected($$update public.ai_recommendations set consumed_at = now()$$), 0, 'ai_recommendations: A cannot update');
select is(t02.affected($$delete from public.ai_recommendations$$), 0, 'ai_recommendations: A cannot delete');

-- ai_events (append-only)
select lives_ok($$insert into public.ai_events (user_id, event_type) values ('02a00000-0000-4000-8000-00000000000a', 'insight')$$,
  'ai_events: A can insert own event');
select is((select count(*)::int from public.ai_events), 2, 'ai_events: A reads own events');
select is(t02.affected($$update public.ai_events set event_type = 'rewritten'$$), 0, 'ai_events: A cannot update');
select is(t02.affected($$delete from public.ai_events$$), 0, 'ai_events: A cannot delete');

-- System rows: readable, not writable or claimable.
select is((select count(*)::int from public.categories where user_id is null and id = 'food'), 1, 'categories: system row readable');
select is((select count(*)::int from public.exercises where id = '02e10000-0000-4000-8000-000000000001'), 1, 'exercises: system row readable');
select is((select count(*)::int from public.workout_templates where id = '02e20000-0000-4000-8000-000000000001'), 1, 'workout_templates: system row readable');
select is((select count(*)::int from public.subjects where id = '02e30000-0000-4000-8000-000000000001'), 1, 'subjects: system row readable');
select is((select count(*)::int from public.topics where id = '02e40000-0000-4000-8000-000000000001'), 1, 'topics: system row readable');

select is(t02.affected($$update public.categories set name = 'x' where id = 'food'$$), 0, 'categories: system row not updatable');
select is(t02.affected($$update public.categories set user_id = '02a00000-0000-4000-8000-00000000000a' where id = 'food'$$), 0, 'categories: system row not claimable');
select is(t02.affected($$delete from public.categories where user_id is null$$), 0, 'categories: system rows not deletable');
select throws_ok($$insert into public.categories (id, user_id, name, slug) values ('t02-sys', null, 'x', 'x')$$, '42501', null, 'categories: cannot insert a system row');

select is(t02.affected($$update public.exercises set name = 'x' where user_id is null$$), 0, 'exercises: system rows not updatable');
select is(t02.affected($$delete from public.exercises where user_id is null$$), 0, 'exercises: system rows not deletable');
select throws_ok($$insert into public.exercises (user_id, name) values (null, 'x')$$, '42501', null, 'exercises: cannot insert a system row');

select is(t02.affected($$update public.workout_templates set name = 'x' where user_id is null$$), 0, 'workout_templates: system rows not updatable');
select is(t02.affected($$delete from public.workout_templates where user_id is null$$), 0, 'workout_templates: system rows not deletable');
select throws_ok($$insert into public.workout_templates (user_id, name, category) values (null, 'x', 'x')$$, '42501', null, 'workout_templates: cannot insert a system row');

select is(t02.affected($$update public.subjects set name = 'x' where user_id is null$$), 0, 'subjects: system rows not updatable');
select is(t02.affected($$delete from public.subjects where user_id is null$$), 0, 'subjects: system rows not deletable');
select throws_ok($$insert into public.subjects (user_id, name, slug) values (null, 'x', 'x')$$, '42501', null, 'subjects: cannot insert a system row');

select is(t02.affected($$update public.topics set name = 'x' where user_id is null$$), 0, 'topics: system rows not updatable');
select is(t02.affected($$delete from public.topics where user_id is null$$), 0, 'topics: system rows not deletable');
select throws_ok($$insert into public.topics (user_id, name, slug) values (null, 'x', 'x')$$, '42501', null, 'topics: cannot insert a system row');

------------------------------------------------------------------------------
-- As N (anonymous user): same server-owned write restrictions.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"02c00000-0000-4000-8000-00000000000c","role":"authenticated","is_anonymous":true}', true);
select throws_ok($$insert into public.entitlements (user_id, entitlement_key, active) values ('02c00000-0000-4000-8000-00000000000c', 'plus', true)$$,
  '42501', null, 'entitlements: anonymous N cannot insert');
select throws_ok($$insert into public.subscriptions (user_id, scope, client_id, status) values ('02c00000-0000-4000-8000-00000000000c', 'plus', 'x', 'active')$$,
  '42501', null, 'subscriptions: anonymous N cannot insert scope plus');
select throws_ok($$insert into public.bank_accounts (user_id) values ('02c00000-0000-4000-8000-00000000000c')$$,
  '42501', null, 'bank_accounts: anonymous N cannot insert');
select throws_ok($$insert into public.ai_recommendations (user_id, recommendation_type) values ('02c00000-0000-4000-8000-00000000000c', 'tip')$$,
  '42501', null, 'ai_recommendations: anonymous N cannot insert');

------------------------------------------------------------------------------
-- anon role: system rows are readable (policy has no role restriction), nothing writable.
------------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select ok((select count(*) from public.categories where user_id is null) >= 1, 'pinned: anon role can read system categories');
select throws_ok($$insert into public.entitlements (user_id, entitlement_key, active) values ('02a00000-0000-4000-8000-00000000000a', 'plus', true)$$,
  '42501', null, 'entitlements: anon role cannot insert');

------------------------------------------------------------------------------
-- Final state (as postgres) is unchanged.
------------------------------------------------------------------------------
reset role;
select is((select active from public.entitlements where id = '02e00000-0000-4000-8000-000000000001'), false, 'entitlement still inactive');
select is((select status from public.subscriptions where id = '02500000-0000-4000-8000-000000000001'), 'expired', 'plus subscription unchanged');
select is((select scope from public.subscriptions where id = '02500000-0000-4000-8000-000000000002'), 'finance', 'finance subscription not relabelled');
select is((select status from public.bank_accounts where id = '02ba0000-0000-4000-8000-000000000001'), 'linked', 'bank account unchanged');
select is((select consumed_at from public.ai_recommendations where id = '02a10000-0000-4000-8000-000000000001'), null, 'ai_recommendation unchanged');
select is((select event_type from public.ai_events where id = '02a20000-0000-4000-8000-000000000001'), 'insight', 'ai_event unchanged');
select is((select name from public.categories where id = 'food'), 'Food', 'system category unchanged');
select is((select user_id from public.categories where id = 'food'), null, 'system category still unowned');

-- service_role (Edge Functions / webhook) can write entitlements.
set local role service_role;
select lives_ok($$update public.entitlements set active = true where id = '02e00000-0000-4000-8000-000000000001'$$,
  'service_role can write entitlements (control)');
reset role;
select is((select active from public.entitlements where id = '02e00000-0000-4000-8000-000000000001'), true, 'service_role write took effect');

select * from finish();
rollback;
