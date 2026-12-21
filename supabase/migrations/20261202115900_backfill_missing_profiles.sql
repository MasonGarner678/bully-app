-- Runs before 20261202120000_phase2_security_and_sync.sql, which adds a foreign key from
-- group_members.user_id to profiles(id). Any auth user without a profile row (e.g. a profile
-- deleted by hand) would make that migration fail, so create the missing rows first.
-- Names are left empty on purpose: don't derive public usernames from email addresses.
insert into public.profiles (id, bully_intensity, appearance_preference, notifications_enabled)
select u.id, 'medium', 'dark', true
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;
