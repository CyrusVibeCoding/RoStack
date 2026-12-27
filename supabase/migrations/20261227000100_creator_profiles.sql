begin;

alter table public.profiles
  add column specialties text not null default '' check (length(specialties) <= 160),
  add column social_links text[] not null default '{}' check (
    cardinality(social_links) <= 5 and coalesce(array_ndims(social_links),1)=1
    and length(social_links::text) <= 3000),
  add column avatar_key uuid;
grant update(username, specialties, social_links, avatar_key) on public.profiles to authenticated;

alter table public.creators
  add column specialties text not null default '',
  add column social_links text[] not null default '{}',
  add column member_since date;
grant select(specialties, social_links, member_since) on public.creators to authenticated, anon;

create or replace function private.sync_creator() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.onboarding_complete or exists (select from public.creators where id = new.user_id) then
    insert into public.creators (id, account_id, username, name, bio, discipline, avatar, specialties, social_links, member_since)
      values (new.user_id, new.user_id, new.username, coalesce(new.display_name,new.username),
        coalesce(new.biography,''), new.discipline,
        coalesce('/api/avatar/' || new.user_id || '/' || new.avatar_key, new.avatar_url),
        new.specialties, new.social_links,
        (select (created_at at time zone 'UTC')::date from auth.users where id = new.user_id))
      on conflict (id) do update set
        username = excluded.username, name = excluded.name, bio = excluded.bio,
        discipline = excluded.discipline, avatar = excluded.avatar,
        specialties = excluded.specialties, social_links = excluded.social_links,
        member_since = excluded.member_since;
  end if;
  return new;
end;
$$;
update public.creators c set member_since = (u.created_at at time zone 'UTC')::date
from auth.users u where c.account_id = u.id;

-- Posts are published on insert. Media stays behind existing resource visibility checks.
create table public.creator_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.creators(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 3000),
  created_at timestamptz not null default now(),
  resource_id uuid references public.resources(id) on delete set null,
  likes integer not null default 0
);
create index creator_post_feed on public.creator_posts (author_id, created_at desc, id);
create index creator_post_resource on public.creator_posts(resource_id);
create table public.post_likes (
  post_id uuid references public.creator_posts(id) on delete cascade,
  user_id uuid default auth.uid() references public.creators(id) on delete cascade,
  primary key(post_id,user_id)
);
create index post_likes_by_user on public.post_likes(user_id);
create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.creator_posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.creators(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index post_thread on public.post_comments(post_id,created_at,id);
create index post_comments_by_user on public.post_comments(user_id);

alter table public.creator_posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
revoke all on public.creator_posts, public.post_likes, public.post_comments from public, anon, authenticated;
grant select,delete on public.creator_posts, public.post_likes, public.post_comments to authenticated;
grant insert(body,resource_id) on public.creator_posts to authenticated;
grant insert(post_id) on public.post_likes to authenticated;
grant insert(post_id,body) on public.post_comments to authenticated;
create policy read_posts on public.creator_posts for select to authenticated using(true);
create policy publish_post on public.creator_posts for insert to authenticated
  with check (author_id = (select auth.uid()) and (resource_id is null or exists (
    select from public.resources r where r.id = creator_posts.resource_id
      and r.status='published' and r.creator_id = (select auth.uid()))));
create policy remove_post on public.creator_posts for delete to authenticated using(author_id = (select auth.uid()));
create policy own_reactions on public.post_likes for all to authenticated
  using(user_id = (select auth.uid())) with check(user_id = (select auth.uid()));
create policy read_thread on public.post_comments for select to authenticated using(true);
create policy add_reply on public.post_comments for insert to authenticated with check(user_id = (select auth.uid()));
create policy remove_reply on public.post_comments for delete to authenticated using(user_id = (select auth.uid()));

create function private.count_post_likes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.creator_posts set likes = likes + case when tg_op='INSERT' then 1 else -1 end
    where id = coalesce(new.post_id,old.post_id);
  return null;
end;
$$;
revoke all on function private.count_post_likes() from public, anon, authenticated;
create trigger count_post_likes after insert or delete on public.post_likes
  for each row execute function private.count_post_likes();
commit;
