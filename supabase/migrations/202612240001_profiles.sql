begin;

create schema if not exists private;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text check (char_length(display_name) between 1 and 64),
  biography text check (char_length(biography) <= 1000),
  avatar_url text check (avatar_url ~ '^https://' and char_length(avatar_url) <= 2048),
  roblox_username text check (roblox_username ~ '^[A-Za-z0-9_]{3,20}$'),
  created_at timestamptz not null default now(),
  onboarding_complete boolean not null default false
);

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, biography, avatar_url, roblox_username, onboarding_complete)
  on public.profiles to authenticated;

create policy profiles_read_own on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy profiles_update_own on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function private.create_rostack_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text := lower(btrim(new.raw_user_meta_data ->> 'username'));
begin
  if requested_username is null or requested_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'Invalid username' using errcode = '22023';
  end if;
  insert into public.profiles (user_id, username, display_name)
    values (new.id, requested_username, requested_username);
  return new;
end;
$$;

revoke all on function private.create_rostack_profile() from public, anon, authenticated;
create trigger rostack_create_profile after insert on auth.users
  for each row execute function private.create_rostack_profile();

commit;
