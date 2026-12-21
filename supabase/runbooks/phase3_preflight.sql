-- Phase 3 preflight: what would the pending migrations change?
--
-- READ-ONLY (the transaction refuses writes) and prints COUNTS only: no emails, names or ids.
-- Works on the foundation schema as well as after Phase 2/3.
-- Running it on a hosted project still needs the founder's approval.
-- How to read the result: docs/setup/phase-3-migration-runbook.md

begin transaction read only;

with password_users as (
  select u.*,
         exists (select 1 from auth.identities i
                 where i.user_id = u.id and i.provider in ('apple', 'google')) as has_social
  from auth.users u
  where coalesce(u.encrypted_password, '') <> ''
), doomed as (
  select * from password_users
  where coalesce(is_anonymous, false) = false
    and email_confirmed_at is null and last_sign_in_at is null and not has_social
), checks (ord, effect, item, n) as (
  select 1, 'context', 'users: total', count(*) from auth.users
  union all select 2, 'context', 'users: anonymous', count(*) from auth.users where is_anonymous
  union all select 3, 'context', 'migrations already applied', count(*) from supabase_migrations.schema_migrations

  -- 20261207130000_auth_hardening
  union all select 10, 'DELETED', 'password users never confirmed and never signed in', count(*) from doomed
  union all select 11, 'STOP if > 0', '  of those: own a group (cascade would delete it)',
    count(*) from doomed d where exists (select 1 from public.groups g where g.owner_user_id = d.id)
  union all select 12, 'STOP if > 0', '  of those: have transactions, workouts or posts',
    count(*) from doomed d
    where exists (select 1 from public.transactions t where t.user_id = d.id)
       or exists (select 1 from public.workout_sessions w where w.user_id = d.id)
       or exists (select 1 from public.group_posts p where p.user_id = d.id)
  union all select 13, 'PASSWORD CLEARED, SIGNED OUT', 'all other password users',
    (select count(*) from password_users) - (select count(*) from doomed)
  union all select 14, 'STOP if > 0', '  of those: no email and no Apple/Google (would be locked out)',
    count(*) from password_users where coalesce(email, '') = '' and not has_social and not coalesce(is_anonymous, false)
  -- Decision D2: with email confirmation off, GoTrue confirms the address at sign-up.
  union all select 15, 'REVIEW (D2)', '  of those: confirmed within 2 s of sign-up (confirmation was off?)',
    count(*) from password_users
    where email_confirmed_at is not null and email_confirmed_at - created_at < interval '2 seconds'

  -- 20261206140000 and 20261207130000
  union all select 20, 'REVOKED', 'active Plus entitlements',
    count(*) from public.entitlements where entitlement_key = 'plus' and active
  union all select 21, 'STOP if webhook is live', '  of those: source = revenuecat',
    count(*) from public.entitlements where entitlement_key = 'plus' and active and source = 'revenuecat'
  union all select 22, 'REVOKED', 'active or trialing Plus subscriptions',
    count(*) from public.subscriptions where scope = 'plus' and status in ('active', 'trialing')

  -- 20261206160000
  union all select 30, 'NAME CLEARED', 'profiles whose name or username is the email prefix',
    count(*) from public.profiles p join auth.users u on u.id = p.id
    where u.email is not null
      and (p.display_name = split_part(u.email, '@', 1) or p.username = split_part(u.email, '@', 1))

  -- 20261207120000
  union all select 40, 'CATEGORY CLEARED', 'transactions using another user''s category',
    count(*) from public.transactions t join public.categories c on c.id = t.category_id
    where c.user_id is not null and c.user_id <> t.user_id
  union all select 41, 'CATEGORY CLEARED', 'shopping items using another user''s category',
    count(*) from public.shopping_items s join public.categories c on c.id = s.category_id
    where c.user_id is not null and c.user_id <> s.user_id

  -- 20261202115900
  union all select 50, 'PROFILE CREATED', 'users without a profile',
    count(*) from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)
)
select effect, item, n from checks order by ord;

rollback;
