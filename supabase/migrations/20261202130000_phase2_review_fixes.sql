-- Phase 2 security-review follow-ups (apply after 20261202120000_phase2_security_and_sync.sql).

-- Default Supabase grants let `anon` execute public functions; these need a signed-in user.
revoke execute on function public.is_group_member(uuid) from anon;
revoke execute on function public.shares_group_with(uuid) from anon;
revoke execute on function public.sync_finance_state(jsonb, jsonb, jsonb) from anon;

-- Advisor: function_search_path_mutable.
alter function public.set_updated_at() set search_path = public;

-- Finance subscriptions must carry a client id (NOT VALID: legacy rows without one are
-- removed by the next sync, which re-inserts them with client ids).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'subscriptions_finance_client_id_required') then
    alter table public.subscriptions
      add constraint subscriptions_finance_client_id_required
      check (scope <> 'finance' or client_id is not null) not valid;
  end if;
end $$;

-- group_entries must point at a challenge in the same group.
drop policy if exists "group_entries_member_insert" on public.group_entries;
create policy "group_entries_member_insert" on public.group_entries
  for insert with check (
    public.is_group_member(group_id)
    and auth.uid() = user_id
    and exists (
      select 1 from public.group_challenges c
      where c.id = challenge_id and c.group_id = group_entries.group_id
    )
  );

drop policy if exists "group_entries_author_update" on public.group_entries;
create policy "group_entries_author_update" on public.group_entries
  for update using (auth.uid() = user_id)
  with check (
    public.is_group_member(group_id)
    and auth.uid() = user_id
    and exists (
      select 1 from public.group_challenges c
      where c.id = challenge_id and c.group_id = group_entries.group_id
    )
  );

-- sync_finance_state v2:
--  * null ids never disable the "delete rows no longer present" step,
--  * finance rows can't collide with the server-owned Plus row ('revenuecat-*' client ids),
--  * conflicts only ever update the caller's own finance rows.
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
    coalesce(t->>'source', 'manual'),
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
        source = excluded.source,
        external_id = excluded.external_id,
        expense_tag = excluded.expense_tag,
        occurred_at = excluded.occurred_at
    where public.transactions.user_id = uid;

  delete from public.transactions
  where user_id = uid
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
