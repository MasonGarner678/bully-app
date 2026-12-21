-- Auth hardening (Phase 3 remediation, 2026-12-07): H3, M3, M4, M5 of the security review.
--
-- Bully never uses passwords: users start anonymous and attach an email (OTP), Apple or Google.
-- Before the before-user-created hook (20261206150000), password sign-up was open, so a
-- database may contain password credentials created by anyone, including accounts registered
-- with someone else's email ("pre-account takeover"), and sessions obtained with them.

------------------------------------------------------------------------------
-- 1. M5: before-user-created hook, fail-closed.
--    The previous version allowed any creation whose event had no client IP, meant for the
--    Admin API, so a missing or renamed field would have let every sign-up through. That branch
--    was also dead: GoTrue does not pass a client IP for admin calls and does not run this hook
--    for /admin/users at all (verified on the local stack, supabase/gotrue v2.197.0: the hook
--    ran for /signup, /otp and /admin/generate_link). The Admin API is protected by the
--    service-role key instead. Consequence: admin generateLink / invite for a NEW email is
--    refused too (403); create such users with admin createUser instead.
--    Now only these are allowed, and anything else, including a malformed event, is refused:
--      * anonymous users,
--      * Apple / Google ID-token sign-ups (app_metadata.provider is set by the server).
------------------------------------------------------------------------------

create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  usr jsonb := event -> 'user';
  app_meta jsonb := coalesce(usr -> 'app_metadata', '{}'::jsonb);
begin
  if jsonb_typeof(usr) = 'object' then
    if (usr ->> 'is_anonymous') = 'true' then
      return '{}'::jsonb;
    end if;
    if (app_meta ->> 'provider') in ('apple', 'google') then
      return '{}'::jsonb;
    end if;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Sign-up with email is not available. Start in the app and save your account from there.'
    )
  );
end;
$$;

revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

------------------------------------------------------------------------------
-- 2. M4 / H3: no usable password credentials through the Auth API.
--    supabase_auth_admin is the role GoTrue uses.
--      * INSERT: any password is dropped (stored as ''). Password sign-up is already refused by
--        the hook; GoTrue's Admin API also assigns a random password when none is given.
--      * UPDATE: setting a password fails. updateUser({ password }) would otherwise let anyone
--        holding a session add a hidden, permanent login (secure_password_change only asks for a
--        recent sign-in, which a stolen session can have).
--    Direct SQL by postgres (migrations, tests) is not affected.
------------------------------------------------------------------------------

create or replace function public.block_auth_passwords()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'supabase_auth_admin' or coalesce(new.encrypted_password, '') = '' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.encrypted_password := '';
    return new;
  end if;
  if new.encrypted_password is distinct from old.encrypted_password then
    raise exception 'password_login_disabled'
      using errcode = '42501', hint = 'Bully accounts use email codes, Apple or Google.';
  end if;
  return new;
end;
$$;

revoke execute on function public.block_auth_passwords() from public, anon, authenticated;
grant execute on function public.block_auth_passwords() to supabase_auth_admin;

drop trigger if exists block_auth_passwords on auth.users;
create trigger block_auth_passwords
  before insert or update of encrypted_password on auth.users
  for each row execute function public.block_auth_passwords();

------------------------------------------------------------------------------
-- 2b. No hidden second login through identity linking.
--    Same threat as a password: whoever holds a (stolen) session of a saved account could
--    call linkIdentity with THEIR Apple/Google ID token and keep a permanent login the owner
--    never sees. An Apple/Google identity may only be added to a user that has no identity yet:
--      * a new Apple/Google sign-up (user row created in the same transaction),
--      * the upgrade of an anonymous user (anonymous users have no identities).
--    Adding Apple/Google to an account that already has email/Apple/Google is refused,
--    including GoTrue's automatic linking by matching email: such users sign in with the
--    method they saved. (Allowing it later needs re-authentication; product decision.)
------------------------------------------------------------------------------

create or replace function public.block_identity_linking()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'supabase_auth_admin' or new.provider not in ('apple', 'google') then
    return new;
  end if;
  if exists (select 1 from auth.identities i where i.user_id = new.user_id) then
    raise exception 'identity_link_disabled'
      using errcode = '42501', hint = 'Sign in with the method saved on this account.';
  end if;
  return new;
end;
$$;

revoke execute on function public.block_identity_linking() from public, anon, authenticated;
grant execute on function public.block_identity_linking() to supabase_auth_admin;

drop trigger if exists block_identity_linking on auth.identities;
create trigger block_identity_linking
  before insert on auth.identities
  for each row execute function public.block_identity_linking();

------------------------------------------------------------------------------
-- Audit log for the one-time remediations below. `supabase db push` discards function
-- output, so what was changed is recorded here. Owner (postgres) only: RLS on, no policies,
-- no grants. No foreign key, so entries survive the deletion they record.
------------------------------------------------------------------------------

create table if not exists public.security_remediation_log (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  action text not null,
  user_id uuid,
  detail jsonb not null default '{}'::jsonb
);
alter table public.security_remediation_log enable row level security;
revoke all on table public.security_remediation_log from public, anon, authenticated, service_role;

------------------------------------------------------------------------------
-- 3. H3: remove legacy password credentials.
--    a) Password users that were never confirmed and never signed in, with no Apple/Google
--       identity: these could not be used by anyone yet, and are exactly what a pre-registration
--       of someone else's email looks like. Deleted, which frees the email for its real owner.
--       (Never signed in => no session => RLS let them create no app data.)
--    b) Every other password: cleared, and that user's sessions and refresh tokens revoked, so
--       a session obtained with a (possibly attacker-set) password stops working. Legitimate
--       users sign in again with an email code; their data is untouched.
--    Callable again later (e.g. before each hosted push); returns what it changed.
------------------------------------------------------------------------------

create or replace function public.remediate_legacy_password_accounts()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
  cleared_ids uuid[];
begin
  insert into public.security_remediation_log (action, user_id, detail)
  select 'legacy_password_user_deleted', u.id,
         jsonb_build_object('created_at', u.created_at, 'had_email', u.email is not null)
  from auth.users u
  where coalesce(u.encrypted_password, '') <> ''
    and coalesce(u.is_anonymous, false) = false
    and u.email_confirmed_at is null
    and u.last_sign_in_at is null
    and not exists (
      select 1 from auth.identities i
      where i.user_id = u.id and i.provider in ('apple', 'google')
    );

  with doomed as (
    select u.id
    from auth.users u
    where coalesce(u.encrypted_password, '') <> ''
      and coalesce(u.is_anonymous, false) = false
      and u.email_confirmed_at is null
      and u.last_sign_in_at is null
      and not exists (
        select 1 from auth.identities i
        where i.user_id = u.id and i.provider in ('apple', 'google')
      )
  ), removed as (
    delete from auth.users u using doomed d where u.id = d.id returning u.id
  )
  select count(*) into deleted_count from removed;

  select coalesce(array_agg(id), '{}') into cleared_ids
  from auth.users
  where coalesce(encrypted_password, '') <> '';

  insert into public.security_remediation_log (action, user_id)
  select 'legacy_password_cleared', id from unnest(cleared_ids) as id;

  update auth.users set encrypted_password = '' where id = any (cleared_ids);
  delete from auth.refresh_tokens where user_id = any (cleared_ids::text[]);
  delete from auth.sessions where user_id = any (cleared_ids);

  return jsonb_build_object(
    'deleted_unconfirmed_password_users', deleted_count,
    'cleared_passwords', coalesce(array_length(cleared_ids, 1), 0)
  );
end;
$$;

-- Owner (postgres) only: not callable through the API, not even with the service role.
revoke execute on function public.remediate_legacy_password_accounts() from public, anon, authenticated, service_role;

select public.remediate_legacy_password_accounts();

------------------------------------------------------------------------------
-- 4. M3: revoke every Plus grant that predates the RevenueCat webhook.
--    Before Phase 2, clients could write every column of entitlements / plus subscriptions,
--    including source = 'revenuecat' and provider = 'revenuecat', so 20261206140000 (which kept
--    rows claiming to come from RevenueCat) could keep forged grants. Content cannot prove a
--    row is genuine, so ALL existing Plus rows are deactivated. This migration ships in the
--    same push as Phase 2 and before the webhook is deployed, so no genuine webhook row exists
--    yet; the webhook re-creates real grants on the next RevenueCat event. Rows are kept, and
--    every revoked row is listed in security_remediation_log.
--    One-shot: once it has run (logged), later calls change nothing, so it cannot revoke
--    genuine webhook grants if called again after the webhook goes live. Pushing this
--    migration AFTER the webhook is live is still unsafe: see docs/setup/phase-3-accounts.md
--    (resync every subscriber from RevenueCat afterwards in that case).
------------------------------------------------------------------------------

create or replace function public.revoke_untrusted_plus_grants()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  ents integer;
  subs integer;
begin
  if exists (select 1 from public.security_remediation_log where action = 'plus_revocation_done') then
    return jsonb_build_object('entitlements_revoked', 0, 'subscriptions_revoked', 0, 'already_ran', true);
  end if;

  with revoked as (
    update public.entitlements
    set active = false, updated_at = now()
    where entitlement_key = 'plus' and active
    returning user_id, source, expires_at
  ), logged as (
    insert into public.security_remediation_log (action, user_id, detail)
    select 'plus_entitlement_revoked', user_id, jsonb_build_object('source', source, 'expires_at', expires_at)
    from revoked
    returning 1
  )
  select count(*) into ents from logged;

  with revoked as (
    update public.subscriptions
    set status = 'revoked', updated_at = now()
    where scope = 'plus' and status in ('active', 'trialing')
    returning user_id, provider, client_id
  ), logged as (
    insert into public.security_remediation_log (action, user_id, detail)
    select 'plus_subscription_revoked', user_id, jsonb_build_object('provider', provider, 'client_id', client_id)
    from revoked
    returning 1
  )
  select count(*) into subs from logged;

  insert into public.security_remediation_log (action, detail)
  values ('plus_revocation_done', jsonb_build_object('entitlements_revoked', ents, 'subscriptions_revoked', subs));

  return jsonb_build_object('entitlements_revoked', ents, 'subscriptions_revoked', subs);
end;
$$;

-- Owner (postgres) only. Never call this once the webhook is live: it would revoke genuine grants.
revoke execute on function public.revoke_untrusted_plus_grants() from public, anon, authenticated, service_role;

select public.revoke_untrusted_plus_grants();
