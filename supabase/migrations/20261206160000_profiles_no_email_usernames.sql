-- Group peers can read each other's profiles, and handle_new_profile defaulted display_name and
-- username to the email's local part, leaking it to every group member. Stop deriving names from
-- email: only use names the user supplied in metadata. Existing rows are cleared where they still
-- equal the email prefix (users can set a name again in the app).

create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id, display_name, username, bully_intensity, appearance_preference, notifications_enabled
  )
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(new.raw_user_meta_data ->> 'username', ''),
    'medium',
    'dark',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;


update public.profiles p
set display_name = case when p.display_name = split_part(u.email, '@', 1) then null else p.display_name end,
    username = case when p.username = split_part(u.email, '@', 1) then null else p.username end,
    updated_at = now()
from auth.users u
where u.id = p.id
  and u.email is not null
  and (p.display_name = split_part(u.email, '@', 1) or p.username = split_part(u.email, '@', 1));
