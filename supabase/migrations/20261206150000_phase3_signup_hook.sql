-- Before-user-created Auth hook (ADR 0003 §5; found by local testing 2026-12-06).
--
-- Pre-account takeover: with password sign-up open, an attacker could register a victim's email
-- with a password. When the victim later confirmed the address by signing in with an email code,
-- the attacker's password kept working on the victim's account.
--
-- Bully never creates email/password or email-code accounts: users start anonymous and attach an
-- email by upgrading (an email change, not a sign-up), or sign up with Apple/Google ID tokens.
-- So only those creations are allowed. Accounts created with the service role via the Admin API
-- (tests, support tooling) are not affected by this hook's purpose and are also allowed.
--
-- Enable in the hosted dashboard: Auth -> Hooks -> Before User Created -> this function.

create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  usr jsonb := event -> 'user';
  provider text := usr -> 'app_metadata' ->> 'provider';
begin
  if coalesce((usr ->> 'is_anonymous')::boolean, false) then
    return '{}'::jsonb;
  end if;
  if provider in ('apple', 'google') then
    return '{}'::jsonb;
  end if;
  -- Admin API creations carry no end-user IP in the event metadata.
  if coalesce(event -> 'metadata' ->> 'ip_address', '') = '' then
    return '{}'::jsonb;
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
