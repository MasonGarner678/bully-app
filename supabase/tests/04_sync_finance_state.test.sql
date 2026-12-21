-- sync_finance_state(p_expected_user, p_transactions, p_categories, p_subscriptions)
-- (v4, 20261207120000: expected-user guard and id-conflict refusal on top of v3).
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '04a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't04-a@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '04b00000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated',
   't04-b@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}');

-- Existing rows (as postgres).
insert into public.categories (id, user_id, name, slug, is_custom) values
  ('t04-b-cat', '04b00000-0000-4000-8000-00000000000b', 'B private', 'b_private', true);
insert into public.transactions (id, user_id, category_id, direction, amount, source, occurred_at) values
  ('t04-a-bank', '04a00000-0000-4000-8000-00000000000a', null, 'expense', 11, 'bank', '2026-11-01'),
  ('t04-b-1',    '04b00000-0000-4000-8000-00000000000b', 't04-b-cat', 'expense', 22, 'manual', '2026-11-01'),
  ('t04-b-bank', '04b00000-0000-4000-8000-00000000000b', null, 'expense', 33, 'bank', '2026-11-01');
insert into public.subscriptions (user_id, scope, client_id, provider, status) values
  ('04a00000-0000-4000-8000-00000000000a', 'plus', 'revenuecat-04a', 'revenuecat', 'active');
insert into public.subscriptions (user_id, scope, client_id, name, monthly_amount) values
  ('04b00000-0000-4000-8000-00000000000b', 'finance', 'shared-client-id', 'B sub', 9);

-- The payload used for the first sync, kept in a table so it can be replayed.
create temporary table t04_payload (tx jsonb, cats jsonb, subs jsonb);
insert into t04_payload values (
  $$[
    {"id":"t04-a-1","direction":"expense","amount":5,"occurred_at":"2026-12-01T00:00:00Z","source":"bank","category_id":"t04-a-cat"},
    {"id":"t04-a-2","direction":"income","amount":100,"occurred_at":"2026-12-02T00:00:00Z","category_id":"t04-b-cat"},
    {"id":"t04-a-bank","direction":"expense","amount":1,"occurred_at":"2026-12-01T00:00:00Z","source":"bank"},
    {"id":null,"direction":"expense","amount":7,"occurred_at":"2026-12-01T00:00:00Z"}
  ]$$,
  $$[
    {"id":"t04-a-cat","name":"Coffee Shops"},
    {"id":null,"name":"No id"}
  ]$$,
  $$[
    {"client_id":"a-sub-1","name":"Netflix","monthly_amount":15.99},
    {"client_id":"shared-client-id","name":"Same client id as B","monthly_amount":1},
    {"client_id":"revenuecat-04a","name":"Fake Plus","monthly_amount":0,"status":"active"},
    {"client_id":"revenuecat-other","name":"Fake Plus 2","monthly_amount":0}
  ]$$);
grant select on t04_payload to authenticated, anon;

-- Same payload plus ids that belong to B (a transaction, then a category).
create temporary table t04_colliding (kind text, tx jsonb, cats jsonb, subs jsonb);
insert into t04_colliding
  select 'tx', tx || '[{"id":"t04-b-1","direction":"expense","amount":999,"occurred_at":"2026-12-01T00:00:00Z"}]'::jsonb, cats, subs
  from t04_payload;
insert into t04_colliding
  select 'cat', tx, cats || '[{"id":"t04-b-cat","name":"Hijacked"}]'::jsonb, subs
  from t04_payload;
grant select on t04_colliding to authenticated, anon;

------------------------------------------------------------------------------
-- Auth requirements.
------------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.sync_finance_state(uuid, jsonb, jsonb, jsonb)', 'execute'),
  'anon role has no EXECUTE on sync_finance_state');
select ok(has_function_privilege('authenticated', 'public.sync_finance_state(uuid, jsonb, jsonb, jsonb)', 'execute'),
  'authenticated role has EXECUTE on sync_finance_state');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.sync_finance_state(null, '[]', '[]', '[]')$$, '42501', null, 'anon role cannot call sync');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select public.sync_finance_state(null, '[]', '[]', '[]')$$, '28000', 'not authenticated',
  'authenticated role without a sub (auth.uid() null) raises 28000');

------------------------------------------------------------------------------
-- Guards (H1, H2): wrong expected user, and ids owned by another user. Atomic: nothing written.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"04a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select throws_ok($$select public.sync_finance_state('04b00000-0000-4000-8000-00000000000b', tx, cats, subs) from t04_payload$$,
  'P0001', 'sync_user_mismatch', 'payload built for another user (B) is refused when the session is A');
select throws_ok($$select public.sync_finance_state(null, tx, cats, subs) from t04_payload$$,
  'P0001', 'sync_user_mismatch', 'missing expected user is refused');
select throws_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', tx, cats, subs) from t04_colliding where kind = 'tx'$$,
  'P0001', 'sync_id_conflict', 'a transaction id owned by B fails the whole sync');
select throws_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', tx, cats, subs) from t04_colliding where kind = 'cat'$$,
  'P0001', 'sync_id_conflict', 'a category id owned by B fails the whole sync');
reset role;
-- (No "nothing written" check here: throws_ok runs each call in its own subtransaction, so such
-- a check would pass even for a non-atomic function. A single SQL statement is atomic anyway.)

------------------------------------------------------------------------------
-- First sync as A.
------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"04a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', tx, cats, subs) from t04_payload$$,
  'sync with own bank id, a foreign category reference and revenuecat client ids does not error');
reset role;

-- Own rows written, forced manual.
select results_eq(
  $$ select id, user_id::text, source, amount from public.transactions where user_id = '04a00000-0000-4000-8000-00000000000a' order by id $$,
  $$ values ('t04-a-1'::text, '04a00000-0000-4000-8000-00000000000a'::text, 'manual'::text, 5::numeric(12,2)),
            ('t04-a-2', '04a00000-0000-4000-8000-00000000000a', 'manual', 100),
            ('t04-a-bank', '04a00000-0000-4000-8000-00000000000a', 'bank', 11) $$,
  'A: two manual rows inserted (source forced to manual), bank row untouched, null id skipped');
select is((select category_id from public.transactions where id = 't04-a-1'), 't04-a-cat', 'A: own custom category referenced');
select is((select category_id from public.transactions where id = 't04-a-2'), 'uncategorized',
  'A: reference to another user''s category is replaced with uncategorized');
select is((select count(*)::int from public.categories where user_id = '04a00000-0000-4000-8000-00000000000a'), 1,
  'A: one custom category created (null id skipped)');

-- B untouched.
select results_eq(
  $$ select id, user_id::text, amount, source from public.transactions where user_id = '04b00000-0000-4000-8000-00000000000b' order by id $$,
  $$ values ('t04-b-1'::text, '04b00000-0000-4000-8000-00000000000b'::text, 22::numeric(12,2), 'manual'::text),
            ('t04-b-bank', '04b00000-0000-4000-8000-00000000000b', 33, 'bank') $$,
  'B: transactions untouched by A''s id collision');
select results_eq(
  $$ select user_id::text, name from public.categories where id = 't04-b-cat' $$,
  $$ values ('04b00000-0000-4000-8000-00000000000b'::text, 'B private'::text) $$,
  'B: category untouched by A''s id collision');
select results_eq(
  $$ select name, monthly_amount from public.subscriptions where user_id = '04b00000-0000-4000-8000-00000000000b' $$,
  $$ values ('B sub'::text, 9::numeric(12,2)) $$,
  'B: subscription with the same client_id untouched');

-- Subscriptions: finance rows added, revenuecat-% ignored, plus row untouched.
select results_eq(
  $$ select client_id, scope, status from public.subscriptions where user_id = '04a00000-0000-4000-8000-00000000000a' order by client_id $$,
  $$ values ('a-sub-1'::text, 'finance'::text, 'active'::text),
            ('revenuecat-04a', 'plus', 'active'),
            ('shared-client-id', 'finance', 'active') $$,
  'A: finance subscriptions upserted, revenuecat-% client ids ignored, Plus row untouched');
select is((select name from public.subscriptions where client_id = 'revenuecat-04a'), null,
  'A: Plus row was not overwritten by the fake revenuecat payload');

------------------------------------------------------------------------------
-- Idempotency: replaying the identical payload creates no duplicates.
------------------------------------------------------------------------------
create temporary table t04_before as
  select 'tx' as t, count(*) as n from public.transactions where user_id = '04a00000-0000-4000-8000-00000000000a'
  union all select 'cat', count(*) from public.categories where user_id = '04a00000-0000-4000-8000-00000000000a'
  union all select 'sub', count(*) from public.subscriptions where user_id = '04a00000-0000-4000-8000-00000000000a';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"04a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', tx, cats, subs) from t04_payload$$, 'second identical sync');
select lives_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', tx, cats, subs) from t04_payload$$, 'third identical sync');
reset role;

select results_eq(
  $$ select 'tx' as t, count(*) as n from public.transactions where user_id = '04a00000-0000-4000-8000-00000000000a'
     union all select 'cat', count(*) from public.categories where user_id = '04a00000-0000-4000-8000-00000000000a'
     union all select 'sub', count(*) from public.subscriptions where user_id = '04a00000-0000-4000-8000-00000000000a' $$,
  $$ select t, n from t04_before $$,
  'repeated identical syncs are idempotent (no duplicate rows)');

------------------------------------------------------------------------------
-- Update own row; deletion with a null-id entry in the payload.
------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"04a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a',
    '[{"id":"t04-a-1","direction":"expense","amount":6.5,"occurred_at":"2026-12-01T00:00:00Z","category_id":"t04-a-cat"},
      {"id":null,"direction":"expense","amount":7,"occurred_at":"2026-12-01T00:00:00Z"}]'::jsonb,
    '[{"id":"t04-a-cat","name":"Cafes"},{"id":null,"name":"x"}]'::jsonb,
    '[{"client_id":"a-sub-1","name":"Netflix","monthly_amount":17.99},{"client_id":null,"name":"x"}]'::jsonb)$$,
  'sync with fewer rows and null ids');
reset role;

select results_eq(
  $$ select id, amount, source from public.transactions where user_id = '04a00000-0000-4000-8000-00000000000a' order by id $$,
  $$ values ('t04-a-1'::text, 6.5::numeric(12,2), 'manual'::text), ('t04-a-bank', 11, 'bank') $$,
  'own manual row updated, missing manual row deleted despite null ids, bank row never deleted');
select is((select name from public.categories where id = 't04-a-cat'), 'Cafes', 'own category renamed');
select results_eq(
  $$ select client_id, monthly_amount from public.subscriptions where user_id = '04a00000-0000-4000-8000-00000000000a' order by client_id $$,
  $$ values ('a-sub-1'::text, 17.99::numeric(12,2)), ('revenuecat-04a', null) $$,
  'finance sub updated, missing finance sub deleted despite null client_id, Plus row kept');

-- Empty sync deletes all own manual data, never bank / Plus / other users' rows.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"04a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', null, null, null)$$, 'sync with null payloads');
reset role;
select results_eq(
  $$ select id from public.transactions where user_id = '04a00000-0000-4000-8000-00000000000a' $$,
  $$ values ('t04-a-bank'::text) $$, 'empty sync leaves only the bank row');
select is((select count(*)::int from public.categories where user_id = '04a00000-0000-4000-8000-00000000000a'), 0, 'empty sync deletes own custom categories');
select results_eq(
  $$ select client_id from public.subscriptions where user_id = '04a00000-0000-4000-8000-00000000000a' $$,
  $$ values ('revenuecat-04a'::text) $$, 'empty sync keeps the Plus row');
select is((select count(*)::int from public.transactions where user_id = '04b00000-0000-4000-8000-00000000000b'), 2, 'B still has both transactions');
select is((select count(*)::int from public.categories where user_id = '04b00000-0000-4000-8000-00000000000b'), 1, 'B still has its category');

------------------------------------------------------------------------------
-- Cross-account category references (enforce_own_category, 20261207120000).
-- Before: B could attach rows to A's private category (FKs ignore RLS), probe which category
-- ids exist, and A's sync deleting that category then modified B's row (ON DELETE SET NULL).
------------------------------------------------------------------------------
insert into public.categories (id, user_id, name, slug, is_custom) values
  ('t04-a-secret', '04a00000-0000-4000-8000-00000000000a', 'A secret', 'a_secret', true);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"04b00000-0000-4000-8000-00000000000b","role":"authenticated","is_anonymous":false}', true);
select throws_ok($$insert into public.transactions (id, user_id, category_id, direction, amount, source, occurred_at)
                   values ('t04-b-x', '04b00000-0000-4000-8000-00000000000b', 't04-a-secret', 'expense', 1, 'manual', now())$$,
  '42501', 'category_not_owned', 'B cannot reference A''s private category');
select throws_ok($$insert into public.transactions (id, user_id, category_id, direction, amount, source, occurred_at)
                   values ('t04-b-y', '04b00000-0000-4000-8000-00000000000b', 't04-no-such-cat', 'expense', 1, 'manual', now())$$,
  '42501', 'category_not_owned', 'a missing category gives the same error (no existence probe)');
select throws_ok($$update public.transactions set category_id = 't04-a-secret' where id = 't04-b-1'$$,
  '42501', 'category_not_owned', 'B cannot move its row onto A''s category');
select lives_ok($$insert into public.transactions (id, user_id, category_id, direction, amount, source, occurred_at)
                  values ('t04-b-z', '04b00000-0000-4000-8000-00000000000b', 'food', 'expense', 1, 'manual', now())$$,
  'built-in categories stay usable');
select throws_ok($$insert into public.shopping_items (user_id, title, category_id)
                   values ('04b00000-0000-4000-8000-00000000000b', 'x', 't04-a-secret')$$,
  '42501', 'category_not_owned', 'shopping items: same rule');
reset role;
select throws_ok($$insert into public.transactions (id, user_id, category_id, direction, amount, source, occurred_at)
                   values ('t04-b-svc', '04b00000-0000-4000-8000-00000000000b', 't04-a-secret', 'expense', 1, 'manual', now())$$,
  '42501', 'category_not_owned', 'the rule holds for privileged writers too (trigger, not policy)');

-- A's sync now cannot touch any B row through the category.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"04a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$select public.sync_finance_state('04a00000-0000-4000-8000-00000000000a', '[]', '[]', '[]')$$, 'A syncs (deletes its category)');
reset role;
select is((select category_id from public.transactions where id = 't04-b-1'), 't04-b-cat', 'B''s row unchanged by A''s sync');

select ok(pg_get_functiondef('public.sync_finance_state(uuid, jsonb, jsonb, jsonb)'::regprocedure) like '%pg_advisory_xact_lock%',
  'finance sync serializes per user (advisory lock)');

select * from finish();
rollback;
