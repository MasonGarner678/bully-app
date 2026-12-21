-- Guarded replace-style sync RPCs (Phase 3 security review 2026-12-07: H1, H2, M2).
--
-- The finance and study-content syncs REPLACE the caller's server set: rows missing from the
-- payload are deleted. Two failure modes made that destructive:
--
--   H1  A sync started for user A (anonymous) could reach the server after the device had
--       switched to existing account B. It then ran as B with A's payload and deleted every
--       B row not in that payload. Fix: the client sends the user id it read the payload for
--       (p_expected_user); the server refuses when it differs from auth.uid().
--
--   H2  Ids already owned by ANOTHER user (e.g. local data first synced under an anonymous
--       user whose session was later lost) were silently skipped by ON CONFLICT ... WHERE, and
--       the sync still reported success. The device then replaced its local copy with the
--       server's (missing) rows. Fix: after the upserts, every payload id must belong to the
--       caller; otherwise the whole call fails with 'sync_id_conflict' and nothing changes.
--       The client resolves that by re-running the seed in merge mode (fresh ids for items
--       the account doesn't have).
--
--   M2  Study content was pushed as delete-all then insert from the client (two requests);
--       a failed insert left the account with no study sets. It is now one atomic function.
--
-- Errors use SQLSTATE P0001 with a stable message the client matches on:
--   'sync_user_mismatch', 'sync_id_conflict'.

------------------------------------------------------------------------------
-- 1. sync_finance_state v4 (replaces the 3-argument v3 from 20261206120000).
------------------------------------------------------------------------------

drop function if exists public.sync_finance_state(jsonb, jsonb, jsonb);

create or replace function public.sync_finance_state(
  p_expected_user uuid,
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
  if p_expected_user is distinct from uid then
    raise exception 'sync_user_mismatch' using errcode = 'P0001';
  end if;
  -- One sync per user at a time (finance and study share the lock): two overlapping calls
  -- could otherwise deadlock on the same ids, or an older payload committing last could delete
  -- rows the newer one just wrote.
  perform pg_advisory_xact_lock(hashtextextended('bully.sync:' || uid::text, 0));

  insert into public.categories (id, user_id, name, slug, kind, is_custom)
  select c->>'id', uid, c->>'name', coalesce(c->>'slug', lower(regexp_replace(c->>'name', '\s+', '_', 'g'))), 'expense', true
  from jsonb_array_elements(cats) c
  where c->>'id' is not null and c->>'name' is not null
  on conflict (id) do update
    set name = excluded.name, slug = excluded.slug
    where public.categories.user_id = uid;

  -- Ids that exist but are not the caller's were skipped above: refuse instead of "succeeding".
  if exists (
    select 1 from jsonb_array_elements(cats) c
    where c->>'id' is not null and c->>'name' is not null
      and not exists (
        select 1 from public.categories x where x.id = c->>'id' and x.user_id = uid
      )
  ) then
    raise exception 'sync_id_conflict' using errcode = 'P0001', detail = 'categories';
  end if;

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
    -- Only the caller's own manual rows; the caller's own bank rows are left untouched.
    where public.transactions.user_id = uid
      and public.transactions.source = 'manual';

  -- Under RLS (security invoker) only the caller's rows are visible, so a payload id with no
  -- visible row belongs to someone else.
  if exists (
    select 1 from jsonb_array_elements(tx) t
    where t->>'id' is not null
      and not exists (
        select 1 from public.transactions x where x.id = t->>'id' and x.user_id = uid
      )
  ) then
    raise exception 'sync_id_conflict' using errcode = 'P0001', detail = 'transactions';
  end if;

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

revoke all on function public.sync_finance_state(uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.sync_finance_state(uuid, jsonb, jsonb, jsonb) to authenticated;

------------------------------------------------------------------------------
-- 2. sync_study_content: atomic replace of the caller's custom study sets.
------------------------------------------------------------------------------

create or replace function public.sync_study_content(
  p_expected_user uuid,
  p_sets jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  sets jsonb := coalesce(p_sets, '[]'::jsonb);
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_expected_user is distinct from uid then
    raise exception 'sync_user_mismatch' using errcode = 'P0001';
  end if;
  -- One sync per user at a time (finance and study share the lock): two overlapping calls
  -- could otherwise deadlock on the same ids, or an older payload committing last could delete
  -- rows the newer one just wrote.
  perform pg_advisory_xact_lock(hashtextextended('bully.sync:' || uid::text, 0));

  insert into public.study_content (
    id, user_id, mode, title, subject, topic, summary, payload, created_at, updated_at
  )
  select
    s->>'id',
    uid,
    s->>'mode',
    s->>'title',
    s->>'subject',
    s->>'topic',
    s->>'summary',
    coalesce(s->'payload', '{}'::jsonb),
    coalesce((s->>'created_at')::timestamptz, now()),
    coalesce((s->>'updated_at')::timestamptz, now())
  from jsonb_array_elements(sets) s
  where s->>'id' is not null
  on conflict (id) do update
    set mode = excluded.mode,
        title = excluded.title,
        subject = excluded.subject,
        topic = excluded.topic,
        summary = excluded.summary,
        payload = excluded.payload,
        updated_at = excluded.updated_at
    where public.study_content.user_id = uid;

  if exists (
    select 1 from jsonb_array_elements(sets) s
    where s->>'id' is not null
      and not exists (
        select 1 from public.study_content x where x.id = s->>'id' and x.user_id = uid
      )
  ) then
    raise exception 'sync_id_conflict' using errcode = 'P0001', detail = 'study_content';
  end if;

  delete from public.study_content
  where user_id = uid
    and id not in (
      select s->>'id' from jsonb_array_elements(sets) s where s->>'id' is not null
    );
end;
$$;

revoke all on function public.sync_study_content(uuid, jsonb) from public, anon;
grant execute on function public.sync_study_content(uuid, jsonb) to authenticated;

------------------------------------------------------------------------------
-- Cross-account isolation of category references.
-- transactions.category_id / shopping_items.category_id reference categories(id) with
-- ON DELETE SET NULL, and foreign keys ignore RLS. So a user could point their rows at another
-- user's private category (and probe which ids exist), and that user's sync, which deletes
-- categories no longer on their phone, would then modify the first user's rows via SET NULL.
-- A row may only reference a built-in category (user_id null) or one of its own user's.
------------------------------------------------------------------------------

create or replace function public.enforce_own_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.category_id is null then
    return new;
  end if;
  if not exists (
    select 1 from public.categories c
    where c.id = new.category_id and (c.user_id is null or c.user_id = new.user_id)
  ) then
    -- Same error whether the category is someone else's or doesn't exist: no existence probe.
    raise exception 'category_not_owned' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_own_category() from public, anon, authenticated;

-- Existing cross-account references (possible since clients could write category_id freely).
update public.transactions t set category_id = null
where t.category_id is not null and not exists (
  select 1 from public.categories c where c.id = t.category_id and (c.user_id is null or c.user_id = t.user_id));
update public.shopping_items s set category_id = null
where s.category_id is not null and not exists (
  select 1 from public.categories c where c.id = s.category_id and (c.user_id is null or c.user_id = s.user_id));

drop trigger if exists enforce_own_category on public.transactions;
create trigger enforce_own_category
  before insert or update of category_id, user_id on public.transactions
  for each row execute function public.enforce_own_category();

drop trigger if exists enforce_own_category on public.shopping_items;
create trigger enforce_own_category
  before insert or update of category_id, user_id on public.shopping_items
  for each row execute function public.enforce_own_category();

