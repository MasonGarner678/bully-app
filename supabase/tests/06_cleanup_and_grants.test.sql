-- cleanup_stale_anonymous_users(max_age) and function grants.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

------------------------------------------------------------------------------
-- Grants.
------------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.is_group_member(uuid)', 'execute'), 'anon: no EXECUTE on is_group_member');
select ok(not has_function_privilege('anon', 'public.shares_group_with(uuid)', 'execute'), 'anon: no EXECUTE on shares_group_with');
select ok(not has_function_privilege('anon', 'public.sync_finance_state(uuid, jsonb, jsonb, jsonb)', 'execute'), 'anon: no EXECUTE on sync_finance_state');
select ok(not has_function_privilege('anon', 'public.sync_study_content(uuid, jsonb)', 'execute'), 'anon: no EXECUTE on sync_study_content');
select ok(has_function_privilege('authenticated', 'public.sync_study_content(uuid, jsonb)', 'execute'), 'authenticated: EXECUTE on sync_study_content');
select hasnt_function('public', 'sync_finance_state', array['jsonb', 'jsonb', 'jsonb'], 'unguarded 3-argument sync_finance_state is gone');
select ok(not has_function_privilege('anon', 'public.cleanup_stale_anonymous_users(interval)', 'execute'), 'anon: no EXECUTE on cleanup_stale_anonymous_users');
select ok(not has_function_privilege('authenticated', 'public.cleanup_stale_anonymous_users(interval)', 'execute'), 'authenticated: no EXECUTE on cleanup_stale_anonymous_users');
select ok(has_function_privilege('service_role', 'public.cleanup_stale_anonymous_users(interval)', 'execute'), 'service_role: EXECUTE on cleanup_stale_anonymous_users');
select ok(not has_function_privilege('public', 'public.cleanup_stale_anonymous_users(interval)', 'execute'), 'PUBLIC: no EXECUTE on cleanup_stale_anonymous_users');
select ok(has_function_privilege('authenticated', 'public.is_group_member(uuid)', 'execute'), 'authenticated: EXECUTE on is_group_member (used by policies)');
select is((select prosecdef from pg_proc where oid = 'public.cleanup_stale_anonymous_users(interval)'::regprocedure), true, 'cleanup is security definer');
select ok((select 'search_path=""' = any (proconfig) from pg_proc where oid = 'public.cleanup_stale_anonymous_users(interval)'::regprocedure), 'cleanup pins an empty search_path');

set local role anon;
select throws_ok($$select public.cleanup_stale_anonymous_users()$$, '42501', null, 'anon role cannot call cleanup');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"06a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select throws_ok($$select public.cleanup_stale_anonymous_users()$$, '42501', null, 'authenticated role cannot call cleanup');
reset role;

------------------------------------------------------------------------------
-- max_age guard.
------------------------------------------------------------------------------
select throws_ok($$select public.cleanup_stale_anonymous_users(interval '6 days')$$, '22023', null, 'refuses max_age < 7 days');
select throws_ok($$select public.cleanup_stale_anonymous_users(null)$$, '22023', null, 'refuses null max_age');

------------------------------------------------------------------------------
-- Users (all created / last signed in 60 days ago unless noted).
--  s1 anonymous, inactive, has data            -> deleted (rows cascade)
--  s2 anonymous, session updated recently      -> kept
--  s3 anonymous, refresh token created recently -> kept
--  s4 anonymous, active entitlement            -> kept
--  s5 anonymous, owns a group with another member -> kept
--  s6 anonymous, owns a group with only itself -> deleted (group cascades)
--  s7 permanent, inactive                      -> kept
--  s8 anonymous, created 2 days ago            -> kept
--  s9 anonymous, session refreshed_at recent (updated_at old) -> kept
--  sa anonymous, only an inactive entitlement  -> deleted
--  sb anonymous, last_sign_in recent but created long ago -> kept
------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
select '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email, '',
       now() - u.created_ago, now() - u.created_ago, now() - u.signin_ago, u.anon, '{}', '{}'
from (values
  ('06000000-0000-4000-8000-000000000001', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-000000000002', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-000000000003', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-000000000004', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-000000000005', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-000000000006', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-000000000007', 't06-s7@test.local', interval '60 days', interval '60 days', false),
  ('06000000-0000-4000-8000-000000000008', null, interval '2 days', interval '2 days', true),
  ('06000000-0000-4000-8000-000000000009', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-00000000000a', null, interval '60 days', interval '60 days', true),
  ('06000000-0000-4000-8000-00000000000b', null, interval '60 days', interval '1 day', true),
  -- a permanent "other member" for s5's group
  ('06000000-0000-4000-8000-0000000000ff', 't06-peer@test.local', interval '1 day', interval '1 day', false)
) as u(id, email, created_ago, signin_ago, anon);

-- s1 data.
insert into public.transactions (id, user_id, direction, amount, occurred_at) values ('t06-s1-tx', '06000000-0000-4000-8000-000000000001', 'expense', 1, now() - interval '59 days');
insert into public.streaks (user_id, mode_id) values ('06000000-0000-4000-8000-000000000001', 'gym');
insert into public.categories (id, user_id, name, slug, is_custom) values ('t06-s1-cat', '06000000-0000-4000-8000-000000000001', 'x', 'x', true);

-- s2: old session row touched recently.
insert into auth.sessions (id, user_id, created_at, updated_at)
values (gen_random_uuid(), '06000000-0000-4000-8000-000000000002', now() - interval '60 days', now() - interval '1 hour');
-- s3: old session, recent refresh token.
insert into auth.sessions (id, user_id, created_at, updated_at)
values ('06500000-0000-4000-8000-000000000003', '06000000-0000-4000-8000-000000000003', now() - interval '60 days', now() - interval '60 days');
insert into auth.refresh_tokens (instance_id, token, user_id, revoked, created_at, updated_at, session_id)
values ('00000000-0000-0000-0000-000000000000', 't06-token-s3', '06000000-0000-4000-8000-000000000003', false,
        now() - interval '1 hour', now() - interval '1 hour', '06500000-0000-4000-8000-000000000003');
-- s4: active entitlement.
insert into public.entitlements (user_id, entitlement_key, active, source) values ('06000000-0000-4000-8000-000000000004', 'plus', true, 'revenuecat');
-- s5: owns a group with another member.
insert into public.groups (id, owner_user_id, name) values ('06900000-0000-4000-8000-000000000005', '06000000-0000-4000-8000-000000000005', 'S5 group');
insert into public.group_members (group_id, user_id, role) values ('06900000-0000-4000-8000-000000000005', '06000000-0000-4000-8000-0000000000ff', 'member');
-- s6: owns a group alone.
insert into public.groups (id, owner_user_id, name) values ('06900000-0000-4000-8000-000000000006', '06000000-0000-4000-8000-000000000006', 'S6 group');
-- s9: old session, refreshed_at recent (timestamp without time zone, UTC).
insert into auth.sessions (id, user_id, created_at, updated_at, refreshed_at)
values (gen_random_uuid(), '06000000-0000-4000-8000-000000000009', now() - interval '60 days', now() - interval '60 days',
        (now() - interval '1 hour') at time zone 'UTC');
-- sa: inactive entitlement only.
insert into public.entitlements (user_id, entitlement_key, active, source) values ('06000000-0000-4000-8000-00000000000a', 'plus', false, 'revenuecat');
-- s7 (permanent) data: must survive.
insert into public.transactions (id, user_id, direction, amount, occurred_at) values ('t06-s7-tx', '06000000-0000-4000-8000-000000000007', 'expense', 1, now() - interval '59 days');

-- Run as service_role (how the future job would call it).
set local role service_role;
select ok(public.cleanup_stale_anonymous_users() >= 3, 'cleanup returns the number of deleted users (>= our 3 stale ones)');
reset role;

select results_eq(
  $$ select id::text from auth.users where id::text like '06000000-%' order by id $$,
  $$ values ('06000000-0000-4000-8000-000000000002'::text), ('06000000-0000-4000-8000-000000000003'),
            ('06000000-0000-4000-8000-000000000004'), ('06000000-0000-4000-8000-000000000005'),
            ('06000000-0000-4000-8000-000000000007'), ('06000000-0000-4000-8000-000000000008'),
            ('06000000-0000-4000-8000-000000000009'), ('06000000-0000-4000-8000-00000000000b'),
            ('06000000-0000-4000-8000-0000000000ff') $$,
  'exactly s1, s6 and sa were deleted');

select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000001'), 0, 's1 (stale anonymous) deleted');
select is((select count(*)::int from public.profiles where id = '06000000-0000-4000-8000-000000000001'), 0, 's1 profile cascaded');
select is((select count(*)::int from public.transactions where user_id = '06000000-0000-4000-8000-000000000001'), 0, 's1 transactions cascaded');
select is((select count(*)::int from public.streaks where user_id = '06000000-0000-4000-8000-000000000001'), 0, 's1 streaks cascaded');
select is((select count(*)::int from public.categories where user_id = '06000000-0000-4000-8000-000000000001'), 0, 's1 categories cascaded');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000002'), 1, 's2 kept (recent session activity)');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000003'), 1, 's3 kept (recent refresh token)');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000004'), 1, 's4 kept (active entitlement)');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000005'), 1, 's5 kept (owns a group with other members)');
select is((select count(*)::int from public.groups where id = '06900000-0000-4000-8000-000000000005'), 1, 's5 group kept');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000006'), 0, 's6 deleted (group had no other members)');
select is((select count(*)::int from public.groups where id = '06900000-0000-4000-8000-000000000006'), 0, 's6 solo group cascaded');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000007'), 1, 's7 kept (permanent user is never deleted)');
select is((select count(*)::int from public.transactions where id = 't06-s7-tx'), 1, 's7 data kept');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000008'), 1, 's8 kept (new anonymous user)');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-000000000009'), 1, 's9 kept (session refreshed_at recent)');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-00000000000a'), 0, 'sa deleted (inactive entitlement does not protect)');
select is((select count(*)::int from auth.users where id = '06000000-0000-4000-8000-00000000000b'), 1, 'sb kept (recent last_sign_in_at)');

select is((select count(*)::int from auth.users where id::text like '06000000-%'), 9, 'sanity: 9 synthetic users remain');

select * from finish();
rollback;
