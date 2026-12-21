-- Groups: owner membership via trigger, self-join only as 'member', member-only reads,
-- author-only edits, entries tied to a challenge in the same group, peer profile reads.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- A owns G1, C owns G2, B joins G1, D is an outsider.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '05a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   't05-a@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '05b00000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated',
   't05-b@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '05c00000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated',
   't05-c@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '05d00000-0000-4000-8000-00000000000d', 'authenticated', 'authenticated',
   't05-d@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}');

create schema t05;
grant usage on schema t05 to authenticated;
create function t05.affected(sql text) returns int language plpgsql as $f$
declare n int;
begin
  execute sql;
  get diagnostics n = row_count;
  return n;
end $f$;
grant execute on all functions in schema t05 to authenticated;

set local role authenticated;

------------------------------------------------------------------------------
-- A creates G1 (client insert); the trigger adds A as owner.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"05a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$insert into public.groups (id, owner_user_id, name) values ('05900000-0000-4000-8000-000000000001', '05a00000-0000-4000-8000-00000000000a', 'G1')$$,
  'A can create a group it owns');
select throws_ok($$insert into public.groups (owner_user_id, name) values ('05b00000-0000-4000-8000-00000000000b', 'Not mine')$$,
  '42501', null, 'A cannot create a group owned by someone else');
select results_eq(
  $$ select user_id::text, role from public.group_members where group_id = '05900000-0000-4000-8000-000000000001' $$,
  $$ values ('05a00000-0000-4000-8000-00000000000a'::text, 'owner'::text) $$,
  'trigger added the creator as owner');
select lives_ok($$insert into public.group_posts (id, group_id, user_id, body) values ('05910000-0000-4000-8000-000000000001', '05900000-0000-4000-8000-000000000001', '05a00000-0000-4000-8000-00000000000a', 'A post')$$,
  'owner can post');
select lives_ok($$insert into public.group_challenges (id, group_id, title, created_by) values ('05920000-0000-4000-8000-000000000001', '05900000-0000-4000-8000-000000000001', 'C1', '05a00000-0000-4000-8000-00000000000a')$$,
  'owner can create a challenge');

-- C creates G2 with a challenge.
select set_config('request.jwt.claims', '{"sub":"05c00000-0000-4000-8000-00000000000c","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$insert into public.groups (id, owner_user_id, name) values ('05900000-0000-4000-8000-000000000002', '05c00000-0000-4000-8000-00000000000c', 'G2')$$, 'C creates G2');
select lives_ok($$insert into public.group_challenges (id, group_id, title, created_by) values ('05920000-0000-4000-8000-000000000002', '05900000-0000-4000-8000-000000000002', 'C2', '05c00000-0000-4000-8000-00000000000c')$$, 'C creates challenge C2 in G2');

------------------------------------------------------------------------------
-- B before joining: sees nothing of G1.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"05b00000-0000-4000-8000-00000000000b","role":"authenticated","is_anonymous":false}', true);
select is((select count(*)::int from public.groups where id = '05900000-0000-4000-8000-000000000001'), 0, 'non-member cannot see the group');
select is((select count(*)::int from public.group_members where group_id = '05900000-0000-4000-8000-000000000001'), 0, 'non-member cannot see members');
select is((select count(*)::int from public.group_posts where group_id = '05900000-0000-4000-8000-000000000001'), 0, 'non-member cannot read posts');
select is((select count(*)::int from public.group_challenges where group_id = '05900000-0000-4000-8000-000000000001'), 0, 'non-member cannot read challenges');
select is((select count(*)::int from public.profiles where id = '05a00000-0000-4000-8000-00000000000a'), 0, 'non-member cannot read the owner''s profile');
select throws_ok($$insert into public.group_posts (group_id, user_id, body) values ('05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 'x')$$,
  '42501', null, 'non-member cannot post');
select is(t05.affected($$update public.groups set name = 'pwned' where id = '05900000-0000-4000-8000-000000000001'$$), 0, 'non-member cannot rename the group');
select is(t05.affected($$delete from public.groups where id = '05900000-0000-4000-8000-000000000001'$$), 0, 'non-member cannot delete the group');

-- Self-join: never as owner/admin, never on behalf of someone else.
select throws_ok($$insert into public.group_members (group_id, user_id, role) values ('05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 'owner')$$,
  '42501', null, 'cannot self-join as owner');
select throws_ok($$insert into public.group_members (group_id, user_id, role) values ('05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 'admin')$$,
  '42501', null, 'cannot self-join as admin');
select throws_ok($$insert into public.group_members (group_id, user_id, role) values ('05900000-0000-4000-8000-000000000001', '05d00000-0000-4000-8000-00000000000d', 'member')$$,
  '42501', null, 'cannot add another user as member');
select lives_ok($$insert into public.group_members (group_id, user_id, role) values ('05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 'member')$$,
  'pinned: any signed-in user can self-join any group by id as member (no invite check)');
select lives_ok($$insert into public.group_members (group_id, user_id) values ('05900000-0000-4000-8000-000000000002', '05b00000-0000-4000-8000-00000000000b')$$,
  'B also joins G2 (role defaults to member)');

-- No role escalation after joining.
select is(t05.affected($$update public.group_members set role = 'owner' where user_id = '05b00000-0000-4000-8000-00000000000b'$$), 0,
  'member cannot promote itself (no UPDATE policy)');

------------------------------------------------------------------------------
-- B as member of G1.
------------------------------------------------------------------------------
select is((select count(*)::int from public.group_posts where group_id = '05900000-0000-4000-8000-000000000001'), 1, 'member reads posts');
select is((select count(*)::int from public.group_members where group_id = '05900000-0000-4000-8000-000000000001'), 2, 'member sees the member list');
select is((select count(*)::int from public.profiles where id = '05a00000-0000-4000-8000-00000000000a'), 1,
  'pinned: group peers can read each other''s full profile row');
select is((select username from public.profiles where id = '05a00000-0000-4000-8000-00000000000a'), null,
  'peers do not see an email-derived username (migration 20261206160000)');
select is((select count(*)::int from public.profiles where id = '05d00000-0000-4000-8000-00000000000d'), 0, 'cannot read a non-peer profile');
select is(t05.affected($$update public.profiles set display_name = 'x' where id = '05a00000-0000-4000-8000-00000000000a'$$), 0, 'peer cannot update another profile');

select is(t05.affected($$update public.group_posts set body = 'edited' where id = '05910000-0000-4000-8000-000000000001'$$), 0, 'member cannot edit another member''s post');
select is(t05.affected($$delete from public.group_posts where id = '05910000-0000-4000-8000-000000000001'$$), 0, 'member cannot delete another member''s post');
select is(t05.affected($$update public.group_challenges set title = 'x' where id = '05920000-0000-4000-8000-000000000001'$$), 0, 'member cannot edit another member''s challenge');
select is(t05.affected($$update public.groups set name = 'x' where id = '05900000-0000-4000-8000-000000000001'$$), 0, 'member cannot rename the group');
select lives_ok($$insert into public.group_posts (id, group_id, user_id, body) values ('05910000-0000-4000-8000-000000000002', '05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 'B post')$$,
  'member can post');
select throws_ok($$insert into public.group_posts (group_id, user_id, body) values ('05900000-0000-4000-8000-000000000001', '05a00000-0000-4000-8000-00000000000a', 'spoofed')$$,
  '42501', null, 'member cannot post as someone else');
select throws_ok($$update public.group_posts set group_id = '05900000-0000-4000-8000-000000000003' where id = '05910000-0000-4000-8000-000000000002'$$,
  '42501', null, 'member cannot move own post to a group it is not in');

-- Entries: challenge must belong to the same group.
select throws_ok($$insert into public.group_entries (challenge_id, group_id, user_id, value) values ('05920000-0000-4000-8000-000000000002', '05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 1)$$,
  '42501', null, 'entry in G1 cannot reference a G2 challenge');
select lives_ok($$insert into public.group_entries (id, challenge_id, group_id, user_id, value) values ('05930000-0000-4000-8000-000000000001', '05920000-0000-4000-8000-000000000001', '05900000-0000-4000-8000-000000000001', '05b00000-0000-4000-8000-00000000000b', 1)$$,
  'entry with a same-group challenge is allowed');
select throws_ok($$update public.group_entries set challenge_id = '05920000-0000-4000-8000-000000000002' where id = '05930000-0000-4000-8000-000000000001'$$,
  '42501', null, 'entry cannot be moved to a challenge in another group');

------------------------------------------------------------------------------
-- A (owner) vs B's post; D the outsider.
------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"05a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select is(t05.affected($$update public.group_posts set body = 'x' where id = '05910000-0000-4000-8000-000000000002'$$), 0,
  'owner cannot edit a member''s post');
select is(t05.affected($$delete from public.group_posts where id = '05910000-0000-4000-8000-000000000002'$$), 0,
  'pinned: owner cannot delete (moderate) a member''s post');
select is(t05.affected($$delete from public.group_members where user_id = '05b00000-0000-4000-8000-00000000000b'$$), 0,
  'pinned: owner cannot remove a member (only self-leave)');
select is((select count(*)::int from public.group_entries), 1, 'owner reads entries of its group');
select is((select count(*)::int from public.groups where id = '05900000-0000-4000-8000-000000000002'), 0, 'A cannot see G2 (not a member)');

select set_config('request.jwt.claims', '{"sub":"05d00000-0000-4000-8000-00000000000d","role":"authenticated","is_anonymous":false}', true);
select is((select count(*)::int from public.group_posts), 0, 'outsider reads no posts');
select is((select count(*)::int from public.group_entries), 0, 'outsider reads no entries');
select is((select count(*)::int from public.profiles where id in ('05a00000-0000-4000-8000-00000000000a', '05b00000-0000-4000-8000-00000000000b')), 0, 'outsider reads no member profiles');

-- B leaves G1, then loses read access.
select set_config('request.jwt.claims', '{"sub":"05b00000-0000-4000-8000-00000000000b","role":"authenticated","is_anonymous":false}', true);
select is(t05.affected($$delete from public.group_members where group_id = '05900000-0000-4000-8000-000000000001' and user_id = '05b00000-0000-4000-8000-00000000000b'$$), 1, 'member can leave');
select is((select count(*)::int from public.group_posts where group_id = '05900000-0000-4000-8000-000000000001'), 0, 'after leaving, posts are no longer readable');

reset role;
select is((select body from public.group_posts where id = '05910000-0000-4000-8000-000000000001'), 'A post', 'A''s post unchanged');
select is((select role from public.group_members where group_id = '05900000-0000-4000-8000-000000000002' and user_id = '05b00000-0000-4000-8000-00000000000b'), 'member', 'B still only a member of G2');

select * from finish();
rollback;
