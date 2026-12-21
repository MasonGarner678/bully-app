-- Bank data requires a permanent account (ADR 0003 §3): anonymous users never see
-- bank_accounts or source = 'bank' transactions, even their own; no client writes bank rows;
-- anonymous users keep full manual finance.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '03a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't03-a@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '03c00000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated',
   null, '', now(), now(), now(), true, '{}', '{}');

-- Bank rows written "by the server" (as postgres) for both users, even the anonymous one.
insert into public.bank_accounts (user_id, institution_name) values
  ('03a00000-0000-4000-8000-00000000000a', 'Bank A'),
  ('03c00000-0000-4000-8000-00000000000c', 'Bank N');
insert into public.transactions (id, user_id, direction, amount, source, occurred_at) values
  ('t03-a-bank',   '03a00000-0000-4000-8000-00000000000a', 'expense', 10, 'bank',   now()),
  ('t03-a-manual', '03a00000-0000-4000-8000-00000000000a', 'expense', 20, 'manual', now()),
  ('t03-n-bank',   '03c00000-0000-4000-8000-00000000000c', 'expense', 30, 'bank',   now()),
  ('t03-n-manual', '03c00000-0000-4000-8000-00000000000c', 'expense', 40, 'manual', now());

create schema t03;
grant usage on schema t03 to authenticated;
create function t03.affected(sql text) returns int language plpgsql as $f$
declare n int;
begin
  execute sql;
  get diagnostics n = row_count;
  return n;
end $f$;
grant execute on all functions in schema t03 to authenticated;

set local role authenticated;

------------------------------------------------------------------------------
-- Anonymous N.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"03c00000-0000-4000-8000-00000000000c","role":"authenticated","is_anonymous":true}', true);

select is((select count(*)::int from public.bank_accounts), 0, 'anonymous: cannot see own bank_accounts row');
select is((select count(*)::int from public.transactions where source = 'bank'), 0, 'anonymous: cannot see own bank transactions');
select is((select count(*)::int from public.transactions where id = 't03-n-bank'), 0, 'anonymous: bank transaction not visible by id');
select is((select count(*)::int from public.transactions where source = 'manual'), 1, 'anonymous: sees own manual transaction');

select is(t03.affected($$update public.transactions set amount = 1 where id = 't03-n-bank'$$), 0, 'anonymous: cannot update own bank transaction');
select is(t03.affected($$delete from public.transactions where id = 't03-n-bank'$$), 0, 'anonymous: cannot delete own bank transaction');
select throws_ok($$insert into public.transactions (id, user_id, direction, amount, source, occurred_at)
                   values ('t03-n-fake', '03c00000-0000-4000-8000-00000000000c', 'expense', 1, 'bank', now())$$,
  '42501', null, 'anonymous: cannot insert a bank transaction');

-- Manual finance still works anonymously.
select lives_ok($$insert into public.transactions (id, user_id, direction, amount, occurred_at)
                  values ('t03-n-manual-2', '03c00000-0000-4000-8000-00000000000c', 'income', 5, now())$$,
  'anonymous: can insert a manual transaction (source defaults to manual)');
select is(t03.affected($$update public.transactions set amount = 41 where id = 't03-n-manual'$$), 1, 'anonymous: can update own manual transaction');
select is(t03.affected($$delete from public.transactions where id = 't03-n-manual-2'$$), 1, 'anonymous: can delete own manual transaction');
select lives_ok($$insert into public.categories (id, user_id, name, slug, is_custom) values ('t03-n-cat', '03c00000-0000-4000-8000-00000000000c', 'Snacks', 'snacks', true)$$,
  'anonymous: can create a custom category');
select lives_ok($$insert into public.subscriptions (user_id, scope, client_id, name) values ('03c00000-0000-4000-8000-00000000000c', 'finance', 'n-1', 'Phone')$$,
  'anonymous: can create a finance subscription');
select lives_ok($$select public.sync_finance_state('03c00000-0000-4000-8000-00000000000c',
    '[{"id":"t03-n-manual","direction":"expense","amount":42,"occurred_at":"2026-12-01T00:00:00Z"}]'::jsonb,
    '[{"id":"t03-n-cat","name":"Snacks"}]'::jsonb,
    '[{"client_id":"n-1","name":"Phone","monthly_amount":20}]'::jsonb)$$,
  'anonymous: can call sync_finance_state');

------------------------------------------------------------------------------
-- Permanent A.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"03a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);

select is((select count(*)::int from public.bank_accounts), 1, 'permanent: sees own bank_accounts row');
select is((select count(*)::int from public.transactions where source = 'bank'), 1, 'permanent: sees own bank transaction');
select is((select count(*)::int from public.transactions where id = 't03-n-bank'), 0, 'permanent: cannot see the other user''s bank transaction');

select throws_ok($$insert into public.transactions (id, user_id, direction, amount, source, occurred_at)
                   values ('t03-a-fake', '03a00000-0000-4000-8000-00000000000a', 'expense', 1, 'bank', now())$$,
  '42501', null, 'permanent: cannot insert a bank transaction');
select throws_ok($$update public.transactions set source = 'bank' where id = 't03-a-manual'$$,
  '42501', null, 'permanent: cannot relabel manual -> bank');
select is(t03.affected($$update public.transactions set amount = 1 where id = 't03-a-bank'$$), 0, 'permanent: cannot update a bank transaction');
select is(t03.affected($$update public.transactions set source = 'manual' where id = 't03-a-bank'$$), 0, 'permanent: cannot relabel bank -> manual');
select is(t03.affected($$delete from public.transactions where id = 't03-a-bank'$$), 0, 'permanent: cannot delete a bank transaction');
select throws_ok($$insert into public.transactions (id, user_id, direction, amount, source, occurred_at)
                   values ('t03-a-bank', '03a00000-0000-4000-8000-00000000000a', 'expense', 1, 'manual', now())
                   on conflict (id) do update set amount = 1, source = 'manual'$$,
  '42501', null, 'permanent: cannot upsert over a bank transaction');

-- Missing is_anonymous claim is treated as permanent (coalesce(..., false)); pinned.
select set_config('request.jwt.claims', '{"sub":"03c00000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
select is((select count(*)::int from public.bank_accounts), 1,
  'pinned: a JWT without the is_anonymous claim is treated as permanent');

------------------------------------------------------------------------------
-- Final state.
------------------------------------------------------------------------------
reset role;
select results_eq(
  $$ select id, amount, source from public.transactions where source = 'bank' and id like 't03-%' order by id $$,
  $$ values ('t03-a-bank'::text, 10::numeric(12,2), 'bank'::text), ('t03-n-bank', 30, 'bank') $$,
  'bank transactions untouched');
select is((select source from public.transactions where id = 't03-a-manual'), 'manual', 'manual row not relabelled');
select is((select amount from public.transactions where id = 't03-n-manual'), 42::numeric(12,2), 'anonymous manual edits applied (via sync)');

select * from finish();
rollback;
