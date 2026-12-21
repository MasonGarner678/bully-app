-- Phase 3 review fix: cleanup_stale_anonymous_users must not delete anonymous users who are
-- still active. A token refresh doesn't bump last_sign_in_at, and it's not certain that it bumps
-- auth.sessions.updated_at, so also count refresh-token rotation (a new row is created on every
-- refresh) and sessions.refreshed_at as activity.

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
          and (
            coalesce(s.updated_at, s.created_at) >= cutoff
            -- refreshed_at is "timestamp without time zone" (UTC).
            or s.refreshed_at >= (cutoff at time zone 'UTC')
          )
      )
      and not exists (
        -- refresh_tokens.user_id is varchar.
        select 1 from auth.refresh_tokens rt
        where rt.user_id = u.id::text
          and rt.created_at >= cutoff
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
