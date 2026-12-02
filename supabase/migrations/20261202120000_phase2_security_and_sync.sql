-- Phase 2: RLS hardening, finance sync fixes, group fixes.
-- Builds on 20260417_foundation_lock.sql. Re-runnable.

------------------------------------------------------------------------------
-- 1. Group membership helpers: SECURITY DEFINER so they can be used inside
--    group_members' own policies without infinite recursion (42P17).
------------------------------------------------------------------------------

create or replace function public.is_group_member(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = auth.uid()
  );
$$;

create or replace function public.shares_group_with(other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = auth.uid()
      and theirs.user_id = other_user_id
  );
$$;

revoke all on function public.is_group_member(uuid) from public;
revoke all on function public.shares_group_with(uuid) from public;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.shares_group_with(uuid) to authenticated;

------------------------------------------------------------------------------
-- 2. Tables with shared "system" rows (user_id is null): everyone may read them,
--    but only owners may write their own rows. Previously `for all using
--    (auth.uid() = user_id or user_id is null)` let any user update/delete system rows.
------------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['workout_templates', 'exercises', 'categories', 'subjects', 'topics'] loop
    execute format('drop policy if exists "%1$s_owner_or_system" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_read_own_or_system" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_insert_own" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_update_own" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_delete_own" on public.%1$I', t);

    execute format(
      'create policy "%1$s_read_own_or_system" on public.%1$I for select using (user_id is null or auth.uid() = user_id)', t);
    execute format(
      'create policy "%1$s_insert_own" on public.%1$I for insert with check (auth.uid() = user_id)', t);
    execute format(
      'create policy "%1$s_update_own" on public.%1$I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format(
      'create policy "%1$s_delete_own" on public.%1$I for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

------------------------------------------------------------------------------
-- 3. Plus entitlement: clients may only READ. Writes come from the service role
--    (RevenueCat webhook edge function), which bypasses RLS.
------------------------------------------------------------------------------

drop policy if exists "entitlements_self" on public.entitlements;
drop policy if exists "entitlements_select_own" on public.entitlements;
create policy "entitlements_select_own" on public.entitlements
  for select using (auth.uid() = user_id);

-- subscriptions holds both finance bills (scope 'finance', user-managed) and
-- Plus billing (scope 'plus', server-managed).
drop policy if exists "subscriptions_self" on public.subscriptions;
drop policy if exists "subscriptions_select_own" on public.subscriptions;
drop policy if exists "subscriptions_insert_finance" on public.subscriptions;
drop policy if exists "subscriptions_update_finance" on public.subscriptions;
drop policy if exists "subscriptions_delete_finance" on public.subscriptions;

create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = user_id);
create policy "subscriptions_insert_finance" on public.subscriptions
  for insert with check (auth.uid() = user_id and scope = 'finance');
create policy "subscriptions_update_finance" on public.subscriptions
  for update using (auth.uid() = user_id and scope = 'finance')
  with check (auth.uid() = user_id and scope = 'finance');
create policy "subscriptions_delete_finance" on public.subscriptions
  for delete using (auth.uid() = user_id and scope = 'finance');

------------------------------------------------------------------------------
-- 4. Groups: owner membership is created by the server; self-join only as 'member';
--    members can read each other's basic profile; posts/challenges/entries can only
--    be changed by their author.
------------------------------------------------------------------------------

create or replace function public.handle_new_group()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.owner_user_id, 'owner')
  on conflict (group_id, user_id) do update set role = 'owner';
  return new;
end;
$$;

drop trigger if exists on_group_created_add_owner on public.groups;
create trigger on_group_created_add_owner
after insert on public.groups
for each row execute procedure public.handle_new_group();

drop policy if exists "group_members_self_join" on public.group_members;
create policy "group_members_self_join" on public.group_members
  for insert with check (auth.uid() = user_id and role = 'member');

-- Let PostgREST embed profiles(...) from group_members (profiles.id = auth.users.id).
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'group_members_user_id_profiles_fkey'
  ) then
    alter table public.group_members
      add constraint group_members_user_id_profiles_fkey
      foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
end $$;

drop policy if exists "profiles_group_peers_read" on public.profiles;
create policy "profiles_group_peers_read" on public.profiles
  for select using (public.shares_group_with(id));

do $$
declare
  t text;
  author_col text;
begin
  foreach t in array array['group_posts', 'group_challenges', 'group_entries'] loop
    author_col := case when t = 'group_challenges' then 'created_by' else 'user_id' end;

    execute format('drop policy if exists "%1$s_member_access" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_member_read" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_member_insert" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_author_update" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_author_delete" on public.%1$I', t);

    execute format(
      'create policy "%1$s_member_read" on public.%1$I for select using (public.is_group_member(group_id))', t);
    execute format(
      'create policy "%1$s_member_insert" on public.%1$I for insert with check (public.is_group_member(group_id) and auth.uid() = %2$I)', t, author_col);
    execute format(
      'create policy "%1$s_author_update" on public.%1$I for update using (auth.uid() = %2$I) with check (public.is_group_member(group_id) and auth.uid() = %2$I)', t, author_col);
    execute format(
      'create policy "%1$s_author_delete" on public.%1$I for delete using (auth.uid() = %2$I)', t, author_col);
  end loop;
end $$;

------------------------------------------------------------------------------
-- 5. Finance: seed built-in categories (transactions.category_id references them),
--    give finance subscriptions a client id, and replace the client's
--    delete-everything-then-insert sync with one atomic RPC.
------------------------------------------------------------------------------

insert into public.categories (id, user_id, name, slug, kind, is_custom)
values
  ('uncategorized', null, 'Uncategorized', 'uncategorized', 'expense', false),
  ('food', null, 'Food', 'food', 'expense', false),
  ('gas', null, 'Gas', 'gas', 'expense', false),
  ('rent', null, 'Rent', 'rent', 'expense', false),
  ('bills', null, 'Bills', 'bills', 'expense', false),
  ('shopping', null, 'Shopping', 'shopping', 'expense', false),
  ('entertainment', null, 'Entertainment', 'entertainment', 'expense', false),
  ('travel', null, 'Travel', 'travel', 'expense', false),
  ('savings', null, 'Savings', 'savings', 'expense', false),
  ('investing', null, 'Investing', 'investing', 'expense', false),
  ('other', null, 'Other', 'other', 'expense', false)
on conflict (id) do nothing;

alter table public.subscriptions add column if not exists client_id text;
create unique index if not exists subscriptions_user_client_id_key
  on public.subscriptions (user_id, client_id);

-- Replaces the user's finance rows with the given state in one transaction.
-- SECURITY INVOKER: RLS still applies; rows are always written for auth.uid().
-- Rows whose id already belongs to another user are skipped (never overwritten).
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
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Custom categories first (transactions reference them).
  insert into public.categories (id, user_id, name, slug, kind, is_custom)
  select c->>'id', uid, c->>'name', coalesce(c->>'slug', lower(regexp_replace(c->>'name', '\s+', '_', 'g'))), 'expense', true
  from jsonb_array_elements(coalesce(p_categories, '[]'::jsonb)) c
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
    coalesce(t->>'source', 'manual'),
    t->>'external_id',
    t->>'expense_tag',
    (t->>'occurred_at')::timestamptz,
    coalesce((t->>'created_at')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_transactions, '[]'::jsonb)) t
  on conflict (id) do update
    set category_id = excluded.category_id,
        direction = excluded.direction,
        amount = excluded.amount,
        description = excluded.description,
        merchant = excluded.merchant,
        source = excluded.source,
        external_id = excluded.external_id,
        expense_tag = excluded.expense_tag,
        occurred_at = excluded.occurred_at
    where public.transactions.user_id = uid;

  delete from public.transactions
  where user_id = uid
    and id not in (select t->>'id' from jsonb_array_elements(coalesce(p_transactions, '[]'::jsonb)) t);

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
  from jsonb_array_elements(coalesce(p_subscriptions, '[]'::jsonb)) s
  on conflict (user_id, client_id) do update
    set name = excluded.name,
        monthly_amount = excluded.monthly_amount,
        next_charge_at = excluded.next_charge_at,
        status = excluded.status;

  delete from public.subscriptions
  where user_id = uid
    and scope = 'finance'
    and (client_id is null or client_id not in (
      select s->>'client_id' from jsonb_array_elements(coalesce(p_subscriptions, '[]'::jsonb)) s
    ));

  delete from public.categories
  where user_id = uid
    and is_custom
    and id not in (select c->>'id' from jsonb_array_elements(coalesce(p_categories, '[]'::jsonb)) c);
end;
$$;

revoke all on function public.sync_finance_state(jsonb, jsonb, jsonb) from public;
grant execute on function public.sync_finance_state(jsonb, jsonb, jsonb) to authenticated;
