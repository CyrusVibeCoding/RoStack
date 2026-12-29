begin;

-- A registered account can follow before it publishes a creator profile.
alter table public.creator_follows
  drop constraint creator_follows_user_id_fkey,
  add constraint creator_follows_user_id_fkey
    foreign key (user_id) references public.profiles(user_id) on delete cascade;

-- Manual follows still require a published creator profile.
alter policy follows_add on public.creator_follows with check (
  user_id = (select auth.uid())
  and exists (select from public.creators c where c.id = user_id and not c.is_demo)
  and exists (select from public.creators c where c.id = creator_id and not c.is_demo)
);

create table private.rostack_pending_signup_follows (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade
);

revoke all on private.rostack_pending_signup_follows from public, anon, authenticated;

create function private.rostack_follow_on_signup() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  cyrus_id constant uuid := '0dc64bc6-46ce-4fbf-965a-8e294fdefeeb';
  follow_target uuid;
begin
  if tg_op = 'INSERT' then
    insert into private.rostack_pending_signup_follows (user_id, creator_id)
      select new.id, c.id
      from public.creators c
      where c.id = cyrus_id and not c.is_demo and c.id <> new.id;
  elsif old.email_confirmed_at is not null then
    return new;
  end if;

  if new.email_confirmed_at is not null then
    delete from private.rostack_pending_signup_follows where user_id = new.id
      returning creator_id into follow_target;
    if found then
      -- Creator publication uses the same profile row, so its initial count
      -- and the existing follow count trigger cannot miss each other's writes.
      perform 1 from public.profiles where user_id = new.id for no key update;
      insert into public.creator_follows (user_id, creator_id)
        values (new.id, follow_target)
        on conflict (user_id, creator_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.rostack_follow_on_signup() from public, anon, authenticated;
-- INSERT runs after rostack_create_profile. UPDATE handles email confirmation only.
create trigger rostack_signup_follow after insert or update of email_confirmed_at on auth.users
  for each row execute function private.rostack_follow_on_signup();

-- The existing count trigger updates both creator rows when they exist. Initialize
-- the outgoing count when a creator profile first becomes public.
create function private.rostack_initialize_following() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.creators set following = (
    select count(*) from public.creator_follows where user_id = new.id
  ) where id = new.id;
  return null;
end;
$$;

revoke all on function private.rostack_initialize_following() from public, anon, authenticated;
create trigger rostack_initialize_following after insert on public.creators
  for each row when (new.account_id is not null) execute function private.rostack_initialize_following();

-- Serialize an early unfollow with the profile update that publishes the creator.
create function private.rostack_lock_profile_on_early_unfollow() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select from public.creators where id = old.user_id) then
    perform 1 from public.profiles where user_id = old.user_id for no key update;
  end if;
  return old;
end;
$$;

revoke all on function private.rostack_lock_profile_on_early_unfollow() from public, anon, authenticated;
create trigger rostack_lock_profile_on_early_unfollow before delete on public.creator_follows
  for each row execute function private.rostack_lock_profile_on_early_unfollow();

commit;
