-- Auth hardening (20261207130000): fail-closed sign-up hook (M5), legacy password remediation
-- (H3), Plus revocation (M3). The password trigger itself only acts for GoTrue's role and is
-- tested end to end in supabase/tests/integration/auth_hardening.test.mjs.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

------------------------------------------------------------------------------
-- M5: hook_before_user_created with sample events.
------------------------------------------------------------------------------
create temporary table t09_events (label text, event jsonb, allowed boolean);
insert into t09_events values
  ('anonymous', '{"user":{"is_anonymous":true,"app_metadata":{}},"metadata":{"ip_address":"1.2.3.4"}}', true),
  ('apple id token', '{"user":{"is_anonymous":false,"app_metadata":{"provider":"apple"}},"metadata":{"ip_address":"1.2.3.4"}}', true),
  ('google id token', '{"user":{"is_anonymous":false,"app_metadata":{"provider":"google"}},"metadata":{"ip_address":"1.2.3.4"}}', true),
  ('email sign-up claiming an admin marker', '{"user":{"is_anonymous":false,"app_metadata":{"provider":"email","bully_admin_created":true}},"metadata":{}}', false),
  ('email/password sign-up', '{"user":{"is_anonymous":false,"app_metadata":{"provider":"email"}},"metadata":{"ip_address":"1.2.3.4"}}', false),
  ('email sign-up with no ip (old exception)', '{"user":{"is_anonymous":false,"app_metadata":{"provider":"email"}},"metadata":{}}', false),
  ('email sign-up, metadata missing', '{"user":{"app_metadata":{"provider":"email"}}}', false),
  ('provider claimed in user_metadata only (client-writable)', '{"user":{"app_metadata":{"provider":"email"},"user_metadata":{"provider":"apple"}},"metadata":{}}', false),
  ('phone sign-up', '{"user":{"is_anonymous":false,"app_metadata":{"provider":"phone"}},"metadata":{"ip_address":"1.2.3.4"}}', false),
  ('is_anonymous as non-boolean text', '{"user":{"is_anonymous":"maybe","app_metadata":{"provider":"email"}}}', false),
  ('no user object', '{"metadata":{}}', false),
  ('user is not an object', '{"user":"x"}', false),
  ('empty event', '{}', false),
  ('null event', null, false);

select is(
  (public.hook_before_user_created(event) ? 'error') = false,
  allowed,
  'hook: ' || label || case when allowed then ' is allowed' else ' is refused' end)
from t09_events;

select is((public.hook_before_user_created('{"user":{"app_metadata":{"provider":"email"}}}') -> 'error' ->> 'http_code')::int, 403,
  'hook: refusal is an HTTP 403 error object');
select ok(not has_function_privilege('authenticated', 'public.hook_before_user_created(jsonb)', 'execute'), 'hook: authenticated cannot call it');
select ok(not has_function_privilege('anon', 'public.hook_before_user_created(jsonb)', 'execute'), 'hook: anon cannot call it');
select ok(has_function_privilege('supabase_auth_admin', 'public.hook_before_user_created(jsonb)', 'execute'), 'hook: GoTrue can call it');

------------------------------------------------------------------------------
-- Password trigger is installed on auth.users for INSERT and UPDATE OF encrypted_password.
------------------------------------------------------------------------------
select is((select count(*)::int from pg_trigger where tgrelid = 'auth.users'::regclass and tgname = 'block_auth_passwords' and tgenabled <> 'D'),
  1, 'password trigger installed and enabled');
select is((select count(*)::int from pg_trigger where tgrelid = 'auth.identities'::regclass and tgname = 'block_identity_linking' and tgenabled <> 'D'),
  1, 'identity-linking trigger installed and enabled (behaviour: integration/auth_hardening.test.mjs)');

-- Audit log: owner only.
select ok(not has_table_privilege('authenticated', 'public.security_remediation_log', 'select'), 'audit log: authenticated cannot read');
select ok(not has_table_privilege('service_role', 'public.security_remediation_log', 'select'), 'audit log: service_role cannot read');
select ok((select relrowsecurity from pg_class where oid = 'public.security_remediation_log'::regclass), 'audit log: RLS enabled');

------------------------------------------------------------------------------
-- H3: legacy password accounts (synthetic, as they could exist from before the hook).
------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        last_sign_in_at, created_at, updated_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  -- a) confirmed, used password account (attacker may know the password; may hold a session)
  ('00000000-0000-0000-0000-000000000000', '09a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't09-confirmed@test.local', extensions.crypt('attacker-pass', extensions.gen_salt('bf')), now(), now(), now(), now(), false,
   '{"provider":"email","providers":["email"]}', '{}'),
  -- b) pre-registration of someone else's email: unconfirmed, never signed in
  ('00000000-0000-0000-0000-000000000000', '09b00000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated',
   't09-prereg@test.local', extensions.crypt('attacker-pass', extensions.gen_salt('bf')), null, null, now(), now(), false,
   '{"provider":"email","providers":["email"]}', '{}'),
  -- c) unconfirmed but has signed in (e.g. confirmations were off): kept, password cleared
  ('00000000-0000-0000-0000-000000000000', '09c00000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated',
   't09-unconfirmed-used@test.local', extensions.crypt('pw', extensions.gen_salt('bf')), null, now(), now(), now(), false,
   '{"provider":"email","providers":["email"]}', '{}'),
  -- d) unconfirmed, never signed in, but has an Apple identity: kept
  ('00000000-0000-0000-0000-000000000000', '09d00000-0000-4000-8000-00000000000d', 'authenticated', 'authenticated',
   't09-apple@test.local', extensions.crypt('pw', extensions.gen_salt('bf')), null, null, now(), now(), false,
   '{"provider":"apple","providers":["apple"]}', '{}'),
  -- e) normal passwordless users: anonymous and email-code
  ('00000000-0000-0000-0000-000000000000', '09e00000-0000-4000-8000-00000000000e', 'authenticated', 'authenticated',
   null, '', null, now(), now(), now(), true, '{}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '09f00000-0000-4000-8000-00000000000f', 'authenticated', 'authenticated',
   't09-otp@test.local', null, now(), now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}');

insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at) values
  ('t09-apple-sub', '09d00000-0000-4000-8000-00000000000d', '{"sub":"t09-apple-sub"}', 'apple', now(), now());

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('09a5e551-0000-4000-8000-00000000000a', '09a00000-0000-4000-8000-00000000000a', now(), now()),
  ('09e5e551-0000-4000-8000-00000000000e', '09e00000-0000-4000-8000-00000000000e', now(), now());
insert into auth.refresh_tokens (token, user_id, session_id, revoked, created_at, updated_at) values
  ('t09-token-a', '09a00000-0000-4000-8000-00000000000a', '09a5e551-0000-4000-8000-00000000000a', false, now(), now()),
  ('t09-token-e', '09e00000-0000-4000-8000-00000000000e', '09e5e551-0000-4000-8000-00000000000e', false, now(), now());

-- App data for the used accounts (must survive).
insert into public.transactions (id, user_id, direction, amount, occurred_at) values
  ('t09-a-tx', '09a00000-0000-4000-8000-00000000000a', 'expense', 1, now()),
  ('t09-c-tx', '09c00000-0000-4000-8000-00000000000c', 'expense', 2, now());

-- Before: the vulnerable state is real (password verifies).
select ok((select encrypted_password = extensions.crypt('attacker-pass', encrypted_password) from auth.users
           where id = '09a00000-0000-4000-8000-00000000000a'), 'before: legacy password verifies');

select is(public.remediate_legacy_password_accounts(),
  '{"cleared_passwords": 3, "deleted_unconfirmed_password_users": 1}'::jsonb,
  'remediation reports 1 deleted pre-registration and 3 cleared passwords');

select is((select count(*)::int from auth.users where coalesce(encrypted_password, '') <> ''), 0, 'after: no password remains');
select ok(not exists (select 1 from auth.users where id = '09b00000-0000-4000-8000-00000000000b'),
  'after: unconfirmed never-used pre-registration deleted (email freed)');
select is((select count(*)::int from auth.users where id in (
  '09a00000-0000-4000-8000-00000000000a', '09c00000-0000-4000-8000-00000000000c', '09d00000-0000-4000-8000-00000000000d',
  '09e00000-0000-4000-8000-00000000000e', '09f00000-0000-4000-8000-00000000000f')), 5, 'after: every other user kept');
select is((select count(*)::int from auth.sessions where user_id = '09a00000-0000-4000-8000-00000000000a'), 0,
  'after: sessions of the password account revoked');
select is((select count(*)::int from auth.refresh_tokens where user_id = '09a00000-0000-4000-8000-00000000000a'), 0,
  'after: refresh tokens of the password account revoked');
select is((select count(*)::int from auth.sessions where user_id = '09e00000-0000-4000-8000-00000000000e'), 1,
  'after: passwordless users keep their sessions');
select is((select count(*)::int from public.transactions where id in ('t09-a-tx', 't09-c-tx')), 2,
  'after: app data of used accounts untouched');
select is(public.remediate_legacy_password_accounts(),
  '{"cleared_passwords": 0, "deleted_unconfirmed_password_users": 0}'::jsonb, 'remediation is idempotent');
select ok(exists (select 1 from public.security_remediation_log where action = 'legacy_password_user_deleted'
                  and user_id = '09b00000-0000-4000-8000-00000000000b'), 'audit: deleted pre-registration recorded');
select is((select count(*)::int from public.security_remediation_log where action = 'legacy_password_cleared'
           and user_id in ('09a00000-0000-4000-8000-00000000000a', '09c00000-0000-4000-8000-00000000000c', '09d00000-0000-4000-8000-00000000000d')),
  3, 'audit: each cleared password recorded');

select ok(not has_function_privilege('service_role', 'public.remediate_legacy_password_accounts()', 'execute'),
  'remediation: not callable by service_role');
select ok(not has_function_privilege('authenticated', 'public.remediate_legacy_password_accounts()', 'execute'),
  'remediation: not callable by authenticated');

------------------------------------------------------------------------------
-- M3: forged Plus grants (clients could write these columns before Phase 2).
------------------------------------------------------------------------------
insert into public.entitlements (user_id, entitlement_key, active, source, expires_at) values
  ('09e00000-0000-4000-8000-00000000000e', 'plus', true, 'revenuecat', null),   -- forged "revenuecat"
  ('09f00000-0000-4000-8000-00000000000f', 'plus', true, 'client', null);
insert into public.subscriptions (user_id, scope, client_id, provider, status) values
  ('09e00000-0000-4000-8000-00000000000e', 'plus', 'revenuecat-forged', 'revenuecat', 'active'),
  ('09f00000-0000-4000-8000-00000000000f', 'plus', 'stripe-ish', 'stripe', 'trialing');
insert into public.subscriptions (user_id, scope, client_id, name, monthly_amount, status) values
  ('09f00000-0000-4000-8000-00000000000f', 'finance', 't09-netflix', 'Netflix', 10, 'active');

-- Before: the forged row grants Plus to that user (what the app's plusService reads).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"09e00000-0000-4000-8000-00000000000e","role":"authenticated","is_anonymous":true}', true);
select ok((select active from public.entitlements where entitlement_key = 'plus'), 'before: forged revenuecat entitlement is live for its user');
reset role;

-- The migration already ran the one-shot revocation; forget that run to exercise it here.
delete from public.security_remediation_log where action = 'plus_revocation_done';
select is(public.revoke_untrusted_plus_grants(), '{"entitlements_revoked": 2, "subscriptions_revoked": 2}'::jsonb,
  'revocation reports 2 entitlements and 2 plus subscriptions');
select is((select count(*)::int from public.security_remediation_log where action = 'plus_entitlement_revoked'
           and user_id in ('09e00000-0000-4000-8000-00000000000e', '09f00000-0000-4000-8000-00000000000f')), 2,
  'audit: each revoked entitlement recorded');
select is((select count(*)::int from public.entitlements where entitlement_key = 'plus' and active), 0,
  'after: no active plus entitlement, including the forged "revenuecat" one');
select is((select count(*)::int from public.subscriptions where scope = 'plus' and status in ('active', 'trialing')), 0,
  'after: no active plus subscription, including the forged "revenuecat" one');
select is((select status from public.subscriptions where client_id = 't09-netflix'), 'active', 'after: finance subscriptions untouched');
select is((select count(*)::int from public.entitlements where user_id in ('09e00000-0000-4000-8000-00000000000e', '09f00000-0000-4000-8000-00000000000f')),
  2, 'after: rows kept for audit');
-- One-shot: a grant written later (as the webhook would) survives another call.
update public.entitlements set active = true, updated_at = now()
where user_id = '09e00000-0000-4000-8000-00000000000e' and entitlement_key = 'plus';
select is(public.revoke_untrusted_plus_grants() ->> 'already_ran', 'true', 'revocation: second call is a no-op');
select ok((select active from public.entitlements where user_id = '09e00000-0000-4000-8000-00000000000e' and entitlement_key = 'plus'),
  'revocation: a later (webhook) grant is not revoked by a second call');

select ok(not has_function_privilege('service_role', 'public.revoke_untrusted_plus_grants()', 'execute'),
  'revocation: not callable by service_role (would revoke genuine grants once the webhook is live)');

select * from finish();
rollback;
