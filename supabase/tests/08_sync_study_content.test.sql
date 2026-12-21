-- sync_study_content(p_expected_user, p_sets) (20261207120000): atomic replace of the caller's
-- custom study sets, with the expected-user guard and id-conflict refusal.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, created_at, updated_at,
                        last_sign_in_at, is_anonymous, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '08a00000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated',
   null, '', now(), now(), now(), true, '{}', '{}'),
  ('00000000-0000-0000-0000-000000000000', '08b00000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated',
   't08-b@test.local', '', now(), now(), now(), false, '{"provider":"email","providers":["email"]}', '{}');

insert into public.study_content (id, user_id, subject, topic, mode, title) values
  ('t08-a-old', '08a00000-0000-4000-8000-00000000000a', 'Math', 'Old', 'flashcards', 'A old set'),
  ('t08-b-1',   '08b00000-0000-4000-8000-00000000000b', 'Bio',  'Cells', 'quiz', 'B set');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"08a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":true}', true);

select throws_ok($$select public.sync_study_content('08b00000-0000-4000-8000-00000000000b', '[]')$$,
  'P0001', 'sync_user_mismatch', 'payload built for another user is refused');
select throws_ok($$select public.sync_study_content(null, '[]')$$,
  'P0001', 'sync_user_mismatch', 'missing expected user is refused');
select throws_ok($$select public.sync_study_content('08a00000-0000-4000-8000-00000000000a',
    '[{"id":"t08-a-new","mode":"quiz","title":"New","subject":"Chem","topic":"Atoms"},
      {"id":"t08-b-1","mode":"quiz","title":"Hijack","subject":"Bio","topic":"Cells"}]')$$,
  'P0001', 'sync_id_conflict', 'an id owned by B fails the whole sync');
reset role;

select results_eq($$ select id from public.study_content where user_id = '08a00000-0000-4000-8000-00000000000a' $$,
  $$ values ('t08-a-old'::text) $$, 'refused syncs changed nothing for A (old set kept, nothing inserted)');
select results_eq($$ select user_id::text, title from public.study_content where id = 't08-b-1' $$,
  $$ values ('08b00000-0000-4000-8000-00000000000b'::text, 'B set'::text) $$, 'B''s set untouched');

-- A valid replace: one new set, one update of the old one... then a second call drops the old one.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"08a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":true}', true);
select lives_ok($$select public.sync_study_content('08a00000-0000-4000-8000-00000000000a',
    '[{"id":"t08-a-old","mode":"flashcards","title":"Renamed","subject":"Math","topic":"Old","payload":{"flashcards":[{"q":"1+1","a":"2"}]}},
      {"id":"t08-a-new","mode":"quiz","title":"New","subject":"Chem","topic":"Atoms"}]')$$, 'valid sync');
select lives_ok($$select public.sync_study_content('08a00000-0000-4000-8000-00000000000a',
    '[{"id":"t08-a-old","mode":"flashcards","title":"Renamed","subject":"Math","topic":"Old","payload":{"flashcards":[{"q":"1+1","a":"2"}]}},
      {"id":"t08-a-new","mode":"quiz","title":"New","subject":"Chem","topic":"Atoms"}]')$$, 'identical sync again');
reset role;

select results_eq($$ select id, title from public.study_content where user_id = '08a00000-0000-4000-8000-00000000000a' order by id $$,
  $$ values ('t08-a-new'::text, 'New'::text), ('t08-a-old', 'Renamed') $$, 'upserted, renamed, no duplicates');
select is((select payload->'flashcards'->0->>'a' from public.study_content where id = 't08-a-old'), '2', 'payload stored');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"08a00000-0000-4000-8000-00000000000a","role":"authenticated","is_anonymous":true}', true);
select lives_ok($$select public.sync_study_content('08a00000-0000-4000-8000-00000000000a',
    '[{"id":"t08-a-new","mode":"quiz","title":"New","subject":"Chem","topic":"Atoms"}]')$$, 'sync without the old set');
select lives_ok($$select public.sync_study_content('08a00000-0000-4000-8000-00000000000a', null)$$, 'null payload = empty set');
reset role;

select is((select count(*)::int from public.study_content where user_id = '08a00000-0000-4000-8000-00000000000a'), 0,
  'missing sets deleted; empty sync deletes all of A''s sets');
select is((select count(*)::int from public.study_content where user_id = '08b00000-0000-4000-8000-00000000000b'), 1,
  'B''s sets never deleted by A');

select * from finish();
rollback;
