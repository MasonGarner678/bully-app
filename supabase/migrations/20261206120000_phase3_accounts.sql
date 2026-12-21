-- Phase 3: accounts (ADR 0003 §3 and §6).
-- Builds on 20260417_foundation_lock.sql, 20261202120000_*, 20261202130000_*. Re-runnable.
--
-- Founder decision: a permanent (non-anonymous) account is required for bank linking and
-- bank-synced data only. Manual budgets/expenses stay available to anonymous users.
--
-- Anonymous users sign in with the `authenticated` role; they are told apart by the
-- `is_anonymous` JWT claim. The service role (Edge Functions) bypasses RLS.

------------------------------------------------------------------------------
-- 1. Server-owned tables: clients may only read their own rows.
------------------------------------------------------------------------------

-- bank_accounts: written only by the (future) Plaid Edge Function. No client writes exist
-- (mobile/src only selects it). Reading also requires a permanent account.
drop policy if exists "bank_accounts_self" on public.bank_accounts;
drop policy if exists "bank_accounts_select_own_permanent" on public.bank_accounts;
create policy "bank_accounts_select_own_permanent" on public.bank_accounts
  for select to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false
  );

-- ai_recommendations: produced by the AI backend. No client writes exist.
drop policy if exists "ai_recommendations_self" on public.ai_recommendations;
drop policy if exists "ai_recommendations_select_own" on public.ai_recommendations;
create policy "ai_recommendations_select_own" on public.ai_recommendations
  for select to authenticated
  using (auth.uid() = user_id);

-- ai_events: read own rows. The client still logs its own AI calls
-- (mobile/src/services/api/aiService.ts logAiEvent), so own-row INSERT stays allowed;
-- UPDATE and DELETE are removed (an append-only log the client can't rewrite).
drop policy if exists "ai_events_self" on public.ai_events;
drop policy if exists "ai_events_select_own" on public.ai_events;
drop policy if exists "ai_events_insert_own" on public.ai_events;
create policy "ai_events_select_own" on public.ai_events
  for select to authenticated
  using (auth.uid() = user_id);
create policy "ai_events_insert_own" on public.ai_events
  for insert to authenticated
  with check (auth.uid() = user_id);

------------------------------------------------------------------------------
-- 2. Transactions: clients only ever create/change/delete source = 'manual' rows.
--    source = 'bank' rows are written by the service role (future Plaid function) only.
--    The column check allows ('manual', 'bank'), so "client-writable" = 'manual'.
------------------------------------------------------------------------------

drop policy if exists "transactions_self" on public.transactions;
drop policy if exists "transactions_select_own" on public.transactions;
drop policy if exists "transactions_insert_own_manual" on public.transactions;
drop policy if exists "transactions_update_own_manual" on public.transactions;
drop policy if exists "transactions_delete_own_manual" on public.transactions;

-- Bank-synced rows are only visible to permanent accounts (defense in depth: anonymous
-- users can't have any, since the Plaid function requires a permanent account).
create policy "transactions_select_own" on public.transactions
  for select to authenticated
  using (
    auth.uid() = user_id
    and (
      source = 'manual'
      or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false
    )
  );

create policy "transactions_insert_own_manual" on public.transactions
  for insert to authenticated
  with check (auth.uid() = user_id and source = 'manual');

-- USING blocks touching bank rows; WITH CHECK blocks relabelling a manual row as 'bank'.
create policy "transactions_update_own_manual" on public.transactions
  for update to authenticated
  using (auth.uid() = user_id and source = 'manual')
  with check (auth.uid() = user_id and source = 'manual');

create policy "transactions_delete_own_manual" on public.transactions
  for delete to authenticated
  using (auth.uid() = user_id and source = 'manual');

------------------------------------------------------------------------------
-- 3. sync_finance_state v3 (based on v2 in 20261202130000_phase2_review_fixes.sql):
--  * client-supplied transactions are always written as source = 'manual'
--    (the client's `source` field is ignored),
--  * an id that collides with a server-sourced (bank) row never overwrites it,
--  * the "delete rows no longer present" step never deletes server-sourced rows.
--  Kept from v2: security invoker (RLS applies), null-safe NOT IN, caller-only updates,
--  'revenuecat-%' guard, revokes.
------------------------------------------------------------------------------

create or replace function public.sync_finance_state(
  p_transactions jsonb,
  p_categories jsonb,
  p_subscriptions jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  tx jsonb := coalesce(p_transactions, '[]'::jsonb);
  cats jsonb := coalesce(p_categories, '[]'::jsonb);
  subs jsonb := coalesce(p_subscriptions, '[]'::jsonb);
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  insert into public.categories (id, user_id, name, slug, kind, is_custom)
  select c->>'id', uid, c->>'name', coalesce(c->>'slug', lower(regexp_replace(c->>'name', '\s+', '_', 'g'))), 'expense', true
  from jsonb_array_elements(cats) c
  where c->>'id' is not null and c->>'name' is not null
  on conflict (id) do update
    set name = excluded.name, slug = excluded.slug
    where public.categories.user_id = uid;

  insert into public.transactions (
    id, user_id, category_id, direction, amount, description, merchant,
    source, external_id, expense_tag, occurred_at, created_at
  )
  select
    t->>'id',
    uid,
    case
      when t->>'category_id' is null then null
      when exists (
        select 1 from public.categories cat
        where cat.id = t->>'category_id' and (cat.user_id is null or cat.user_id = uid)
      ) then t->>'category_id'
      else 'uncategorized'
    end,
    t->>'direction',
    (t->>'amount')::numeric,
    t->>'description',
    t->>'merchant',
    'manual',
    t->>'external_id',
    t->>'expense_tag',
    (t->>'occurred_at')::timestamptz,
    coalesce((t->>'created_at')::timestamptz, now())
  from jsonb_array_elements(tx) t
  where t->>'id' is not null
  on conflict (id) do update
    set category_id = excluded.category_id,
        direction = excluded.direction,
        amount = excluded.amount,
        description = excluded.description,
        merchant = excluded.merchant,
        external_id = excluded.external_id,
        expense_tag = excluded.expense_tag,
        occurred_at = excluded.occurred_at
    -- Only the caller's own manual rows. The ON CONFLICT WHERE is evaluated before the
    -- UPDATE policy check, so bank rows / other users' rows are skipped, not errors.
    where public.transactions.user_id = uid
      and public.transactions.source = 'manual';

  delete from public.transactions
  where user_id = uid
    and source = 'manual'
    and id not in (
      select t->>'id' from jsonb_array_elements(tx) t where t->>'id' is not null
    );

  insert into public.subscriptions (user_id, client_id, scope, name, monthly_amount, next_charge_at, status, created_at)
  select
    uid,
    s->>'client_id',
    'finance',
    s->>'name',
    (s->>'monthly_amount')::numeric,
    (s->>'next_charge_at')::timestamptz,
    coalesce(s->>'status', 'active'),
    coalesce((s->>'created_at')::timestamptz, now())
  from jsonb_array_elements(subs) s
  where s->>'client_id' is not null
    and s->>'client_id' not like 'revenuecat-%'
  on conflict (user_id, client_id) do update
    set name = excluded.name,
        monthly_amount = excluded.monthly_amount,
        next_charge_at = excluded.next_charge_at,
        status = excluded.status
    where public.subscriptions.user_id = uid
      and public.subscriptions.scope = 'finance';

  delete from public.subscriptions
  where user_id = uid
    and scope = 'finance'
    and (client_id is null or client_id not in (
      select s->>'client_id' from jsonb_array_elements(subs) s where s->>'client_id' is not null
    ));

  delete from public.categories
  where user_id = uid
    and is_custom
    and id not in (
      select c->>'id' from jsonb_array_elements(cats) c where c->>'id' is not null
    );
end;
$$;

revoke all on function public.sync_finance_state(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.sync_finance_state(jsonb, jsonb, jsonb) to authenticated;

------------------------------------------------------------------------------
-- 4. Stale anonymous-user cleanup, for a FUTURE scheduled job (Cron is not adopted yet;
--    nothing schedules this). Service role only.
--
--    Every user-owned table references auth.users (directly or via profiles) with
--    ON DELETE CASCADE, so deleting the auth user removes all of their rows.
--
--    Activity: last_sign_in_at is NOT bumped by token refreshes, so an anonymous user who
--    opens the app daily can keep last_sign_in_at = signup time. We therefore also treat
--    any auth.sessions row updated after the cutoff (refresh-token rotation updates it)
--    as activity.
--
--    Skipped on purpose (deleting them would hurt more than the user's own data):
--      * users with an active entitlement (paid Plus on an anonymous account),
--      * owners of a group that has other members (the cascade would delete the group,
--        including other people's posts/challenges/entries).
------------------------------------------------------------------------------

create or replace function public.cleanup_stale_anonymous_users(
  max_age interval default interval '30 days'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  cutoff timestamptz;
  deleted_count integer;
begin
  if max_age is null or max_age < interval '7 days' then
    raise exception 'max_age must be at least 7 days (got %)', max_age
      using errcode = '22023';
  end if;

  cutoff := now() - max_age;

  with stale as (
    select u.id
    from auth.users u
    where u.is_anonymous
      and coalesce(u.last_sign_in_at, u.created_at) < cutoff
      and not exists (
        select 1 from auth.sessions s
        where s.user_id = u.id
          and coalesce(s.updated_at, s.created_at) >= cutoff
      )
      and not exists (
        select 1 from public.entitlements e
        where e.user_id = u.id and e.active
      )
      and not exists (
        select 1
        from public.groups g
        join public.group_members gm on gm.group_id = g.id
        where g.owner_user_id = u.id and gm.user_id <> u.id
      )
  )
  delete from auth.users u
  using stale
  where u.id = stale.id
    and u.is_anonymous;

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.cleanup_stale_anonymous_users(interval) from public, anon, authenticated;
grant execute on function public.cleanup_stale_anonymous_users(interval) to service_role;
