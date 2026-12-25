begin;

-- Public creator data is separate from account settings and auth identities.
create table public.creators (
  id uuid primary key,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  name text not null check (char_length(btrim(name)) between 1 and 64),
  bio text not null default '' check (char_length(bio) <= 1000),
  discipline text not null default 'Developer' check (char_length(btrim(discipline)) between 1 and 64),
  avatar text,
  verified boolean not null default false,
  is_demo boolean not null default false,
  followers integer not null default 0 check (followers >= 0),
  following integer not null default 0 check (following >= 0),
  account_id uuid unique references public.profiles(user_id) on delete cascade,
  check ((is_demo and account_id is null) or (not is_demo and account_id is not null and id = account_id))
);

alter table public.profiles add column discipline text not null default 'Developer'
  check (char_length(btrim(discipline)) between 1 and 64);
grant update (discipline) on public.profiles to authenticated;

-- Existing auth accounts without RoStack profile metadata can select a handle on first sign-in.
grant insert (user_id, username, display_name) on public.profiles to authenticated;
create policy profiles_create_own on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create function private.sync_creator() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.onboarding_complete or exists (select 1 from public.creators where id = new.user_id) then
    insert into public.creators (id, account_id, username, name, bio, discipline, avatar)
      values (new.user_id, new.user_id, new.username, coalesce(new.display_name,new.username),
        coalesce(new.biography,''), new.discipline, new.avatar_url)
      on conflict (id) do update
        set name = excluded.name, bio = excluded.bio, discipline = excluded.discipline, avatar = excluded.avatar;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_creator() from public, anon, authenticated;
create trigger rostack_sync_creator after insert or update on public.profiles
  for each row execute function private.sync_creator();
update public.profiles set onboarding_complete = true where onboarding_complete;

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,110}$'),
  title text not null check (char_length(btrim(title)) between 4 and 80),
  description text not null check (char_length(btrim(description)) between 20 and 1600),
  category text not null check (category in ('ui-design','builder','vfx-artist','animator','scripting','gfx-artist','game-designer','3d-models','game-systems','audio','ai-prompts')),
  type text not null check (type in ('Template','Asset pack','Showcase','Tutorial','Reference','Prompt')),
  difficulty text not null check (difficulty in ('Beginner','Intermediate','Advanced')),
  tags text[] not null default '{}' check (cardinality(tags) <= 12 and char_length(array_to_string(tags, ',')) <= 140),
  prompt text check (char_length(prompt) <= 4000),
  credits text check (char_length(credits) <= 250),
  ownership_confirmed boolean not null check (ownership_confirmed),
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  likes integer not null default 0 check (likes >= 0),
  saves integer not null default 0 check (saves >= 0),
  views integer not null default 0 check (views >= 0),
  free boolean not null default true,
  demo_image text check (demo_image ~ '^/previews/[a-z0-9-]+\.webp$'),
  demo_download text check (demo_download ~ '^[a-z0-9-]+\.(json|csv)$'),
  check ((status = 'draft') = (published_at is null))
);
create index rostack_published on public.resources (published_at desc, id) where status = 'published';
create index rostack_resources_creator on public.resources (creator_id);

create table public.resource_files (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  kind text not null check (kind in ('images','videos','assets')),
  position integer not null check (position >= 0 and position < case kind when 'images' then 6 when 'videos' then 2 else 1 end),
  original_name text not null check (char_length(original_name) between 1 and 150 and original_name !~ '[[:cntrl:]/\\]'),
  object_path text not null unique check (object_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]+$'),
  mime_type text not null check (
    (kind = 'images' and mime_type in ('image/png','image/jpeg','image/webp','image/gif')) or
    (kind = 'videos' and mime_type in ('video/mp4','video/webm')) or
    (kind = 'assets' and mime_type = 'application/octet-stream')
  ),
  byte_size bigint not null check (byte_size between 1 and (case kind when 'images' then 10 when 'videos' then 50 else 25 end) * 1048576),
  unique (resource_id,kind,position)
);
create table public.resource_likes (
  user_id uuid not null default auth.uid() references public.creators(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  primary key (user_id, resource_id)
);
create table public.resource_bookmarks (like public.resource_likes including defaults including indexes);
alter table public.resource_bookmarks
  add foreign key (user_id) references public.creators(id) on delete cascade,
  add foreign key (resource_id) references public.resources(id) on delete cascade;
create index rostack_likes_resource on public.resource_likes (resource_id);
create index rostack_bookmarks_resource on public.resource_bookmarks (resource_id);
create table public.resource_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.creators(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index rostack_comments_resource on public.resource_comments (resource_id, created_at, id);
create index rostack_comments_user on public.resource_comments (user_id);
create table public.creator_follows (
  user_id uuid not null default auth.uid() references public.creators(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade,
  primary key (user_id, creator_id),
  check (user_id <> creator_id)
);
create index rostack_follows_creator on public.creator_follows (creator_id);
create table public.resource_reports (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  reporter_id uuid default auth.uid() references auth.users(id) on delete set null,
  reason text not null check (reason in ('copyright','unsafe','spam','other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique(resource_id, reporter_id)
);
create index rostack_reports_queue on public.resource_reports (status, created_at);
create index rostack_reports_reporter on public.resource_reports (reporter_id);
create table private.rostack_administrators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
create table private.rostack_moderation_audit (
  id bigint generated always as identity primary key,
  administrator_id uuid not null,
  resource_id uuid not null,
  report_id uuid,
  decision text not null check (decision in ('hide','restore','dismiss','resolve')),
  note text not null check (char_length(btrim(note)) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table private.rostack_administrators enable row level security;
alter table private.rostack_moderation_audit enable row level security;
revoke all on private.rostack_administrators, private.rostack_moderation_audit from public, anon, authenticated;

-- Handles from the original catalog are reserved for the preserved examples.
create or replace function private.create_rostack_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  requested_username text := lower(btrim(new.raw_user_meta_data ->> 'username'));
begin
  if requested_username is null or requested_username !~ '^[a-z0-9_]{3,24}$'
    or exists (select from public.creators where username = requested_username) then
    raise exception 'Invalid or unavailable username' using errcode = '22023';
  end if;
  insert into public.profiles (user_id, username, display_name) values (new.id, requested_username, requested_username);
  return new;
end;
$$;

create function private.rostack_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select from private.rostack_administrators where user_id = (select auth.uid())); $$;
revoke all on function private.rostack_is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.rostack_is_admin() to authenticated;
create function public.rostack_is_admin() returns boolean
language sql stable set search_path = ''
as $$ select private.rostack_is_admin(); $$;
revoke all on function public.rostack_is_admin() from public, anon;
grant execute on function public.rostack_is_admin() to authenticated;

alter table public.creators enable row level security;
alter table public.resources enable row level security;
alter table public.resource_files enable row level security;
alter table public.resource_likes enable row level security;
alter table public.resource_bookmarks enable row level security;
alter table public.resource_comments enable row level security;
alter table public.creator_follows enable row level security;
alter table public.resource_reports enable row level security;

revoke all on public.creators, public.resources, public.resource_files, public.resource_likes,
  public.resource_bookmarks, public.resource_comments, public.creator_follows, public.resource_reports
  from public, anon, authenticated;
grant select (id, username, name, bio, discipline, avatar, verified, is_demo, followers, following)
  on public.creators to anon, authenticated;
grant select on public.resources to anon, authenticated;
grant update (title, description, category, type, difficulty, tags, prompt, credits) on public.resources to authenticated;
grant select (id, resource_id, kind, position, original_name) on public.resource_files to anon, authenticated;
grant select on public.resource_likes, public.resource_bookmarks, public.creator_follows to authenticated;
grant select on public.resource_comments to anon, authenticated;
grant insert (resource_id), delete on public.resource_likes, public.resource_bookmarks to authenticated;
grant insert (creator_id), delete on public.creator_follows to authenticated;
grant insert (resource_id,body), delete on public.resource_comments to authenticated;
grant update (body) on public.resource_comments to authenticated;
grant select on public.resource_reports to authenticated;
grant insert (resource_id, reason, details) on public.resource_reports to authenticated;
grant all on public.creators, public.resources, public.resource_files, public.resource_reports to service_role;

create policy creators_public on public.creators for select to anon, authenticated using (true);
create policy resources_public on public.resources for select to anon, authenticated using (status = 'published');
create policy resources_owned_or_admin on public.resources for select to authenticated
  using (creator_id = (select auth.uid()) or (select private.rostack_is_admin()));
create policy resources_edit_owned on public.resources for update to authenticated
  using (creator_id = (select auth.uid())) with check (creator_id = (select auth.uid()));
create policy files_published on public.resource_files for select to anon, authenticated using (
  exists (select from public.resources r where r.id = resource_id and r.status = 'published')
);

create policy likes_private on public.resource_likes for select to authenticated using (user_id = (select auth.uid()));
create policy likes_add on public.resource_likes for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select from public.resources r where r.id = resource_id and r.status = 'published'));
create policy likes_remove on public.resource_likes for delete to authenticated using (user_id = (select auth.uid()));
create policy bookmarks_private on public.resource_bookmarks for select to authenticated using (user_id = (select auth.uid()));
create policy bookmarks_add on public.resource_bookmarks for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select from public.resources r where r.id = resource_id and r.status = 'published'));
create policy bookmarks_remove on public.resource_bookmarks for delete to authenticated using (user_id = (select auth.uid()));
create policy follows_private on public.creator_follows for select to authenticated using (user_id = (select auth.uid()));
create policy follows_add on public.creator_follows for insert to authenticated with check (user_id = (select auth.uid()));
create policy follows_remove on public.creator_follows for delete to authenticated using (user_id = (select auth.uid()));
create policy comments_public on public.resource_comments for select to anon, authenticated using (
  exists (select from public.resources r where r.id = resource_id and r.status = 'published'));
create policy comments_add on public.resource_comments for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select from public.resources r where r.id = resource_id and r.status = 'published'));
create policy comments_edit on public.resource_comments for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy comments_remove on public.resource_comments for delete to authenticated using (user_id = (select auth.uid()));
create policy reports_visible on public.resource_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.rostack_is_admin()));
create policy reports_submit on public.resource_reports for insert to authenticated with check (
  reporter_id = (select auth.uid()) and exists (select from public.resources r where r.id = resource_id and r.status = 'published'));

create function private.rostack_social_count() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  delta integer := case when tg_op = 'INSERT' then 1 else -1 end;
begin
  if tg_table_name = 'resource_likes' then
    update public.resources set likes = likes + delta where id = coalesce(new.resource_id,old.resource_id);
  elsif tg_table_name = 'resource_bookmarks' then
    update public.resources set saves = saves + delta where id = coalesce(new.resource_id,old.resource_id);
  else
    update public.creators c set
      followers = followers + case when id = coalesce(new.creator_id,old.creator_id) then delta else 0 end,
      following = following + case when id = coalesce(new.user_id,old.user_id) then delta else 0 end
      where id in (coalesce(new.creator_id,old.creator_id),coalesce(new.user_id,old.user_id));
  end if;
  return null;
end;
$$;
revoke all on function private.rostack_social_count() from public, anon, authenticated;
create trigger rostack_likes_count after insert or delete on public.resource_likes for each row execute function private.rostack_social_count();
create trigger rostack_bookmarks_count after insert or delete on public.resource_bookmarks for each row execute function private.rostack_social_count();
create trigger rostack_follows_count after insert or delete on public.creator_follows for each row execute function private.rostack_social_count();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('rostack-images','rostack-images',false,10485760,array['image/png','image/jpeg','image/webp','image/gif']),
 ('rostack-videos','rostack-videos',false,52428800,array['video/mp4','video/webm']),
 ('rostack-assets','rostack-assets',false,26214400,array['application/octet-stream']);

create function private.rostack_upload_allowed(bucket text, path text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.resource_files f join public.resources r on r.id = f.resource_id
    where f.object_path = path and bucket = 'rostack-' || f.kind
      and r.status = 'draft' and r.creator_id = (select auth.uid())
      and r.created_at > now() - interval '1 day'
  );
$$;
revoke all on function private.rostack_upload_allowed(text,text) from public, anon;
grant execute on function private.rostack_upload_allowed(text,text) to authenticated;
create policy rostack_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('rostack-images','rostack-videos','rostack-assets')
    and private.rostack_upload_allowed(bucket_id,name));
-- Existing Storage policies cannot loosen these private buckets.
create policy rostack_storage_anon_guard on storage.objects as restrictive for all to anon
  using (bucket_id not in ('rostack-images','rostack-videos','rostack-assets'))
  with check (bucket_id not in ('rostack-images','rostack-videos','rostack-assets'));
create policy rostack_storage_auth_guard on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('rostack-images','rostack-videos','rostack-assets'))
  with check (bucket_id not in ('rostack-images','rostack-videos','rostack-assets')
    or private.rostack_upload_allowed(bucket_id,name));

-- Publishing is limited to the server after it inspects media signatures.
create function public.rostack_publish(resource uuid, actor uuid) returns text
language plpgsql set search_path = ''
as $$
declare
  entry public.resources%rowtype;
begin
  select * into strict entry from public.resources where id = resource and creator_id = actor for update;
  if entry.status = 'published' then return entry.slug; end if;
  if entry.status <> 'draft' or entry.created_at <= now() - interval '1 day' then raise exception 'Draft unavailable'; end if;
  if not exists (select from public.resource_files where resource_id = resource and kind = 'images') or exists (
    select from public.resource_files f
    where f.resource_id = resource and not exists (
      select from storage.objects o where o.bucket_id = 'rostack-' || f.kind
        and o.name = f.object_path and o.owner_id = actor::text
        and o.metadata->>'size' = f.byte_size::text and o.metadata->>'mimetype' = f.mime_type
    )
  ) then raise exception 'Upload incomplete or invalid'; end if;
  update public.resources set status = 'published', published_at = now() where id = resource;
  return entry.slug;
end;
$$;
revoke all on function public.rostack_publish(uuid,uuid) from public, anon, authenticated;
grant execute on function public.rostack_publish(uuid,uuid) to service_role;

-- A single transaction checks the administrator, resolves the report, and records the audit entry.
-- This private function is reached through a service-only wrapper and rechecks membership.
create function private.rostack_moderate(actor uuid, resource uuid, report uuid, decision text, note text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  current_status text;
begin
  perform 1 from private.rostack_administrators where user_id = actor for share;
  if not found then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if decision not in ('hide','restore','dismiss','resolve') or char_length(btrim(coalesce(note,''))) not between 1 and 1000
    or (report is null and decision in ('resolve','dismiss')) then
    raise exception 'Invalid moderation decision' using errcode = '22023';
  end if;
  select status into strict current_status from public.resources where id = resource and status <> 'draft' for update;
  if (decision = 'hide' and current_status <> 'published') or (decision = 'restore' and current_status <> 'hidden') then
    raise exception 'Resource status changed';
  end if;
  if report is not null then
    update public.resource_reports set status = case when decision = 'dismiss' then 'dismissed' else 'resolved' end, reviewed_at = now()
    where id = report and resource_id = resource and status = 'open';
    if not found then raise exception 'Report is no longer open'; end if;
  end if;
  if decision in ('hide','restore') then
    update public.resources set status = case when decision = 'hide' then 'hidden' else 'published' end
    where id = resource;
  end if;
  insert into private.rostack_moderation_audit (administrator_id,resource_id,report_id,decision,note)
  values (actor,resource,report,decision,btrim(note));
end;
$$;
revoke all on function private.rostack_moderate(uuid,uuid,uuid,text,text) from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.rostack_moderate(uuid,uuid,uuid,text,text) to service_role;
create function public.rostack_moderate(actor uuid, resource uuid, report uuid, decision text, note text) returns void
language sql set search_path = ''
as $$ select private.rostack_moderate(actor, resource, report, decision, note); $$;
revoke all on function public.rostack_moderate(uuid,uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.rostack_moderate(uuid,uuid,uuid,text,text) to service_role;

create function private.rostack_count_view(resource uuid) returns void
language sql security definer set search_path = ''
as $$ update public.resources set views = views + 1 where id = resource and status = 'published'; $$;
revoke all on function private.rostack_count_view(uuid) from public, anon, authenticated;
grant execute on function private.rostack_count_view(uuid) to service_role;
create function public.rostack_count_view(resource uuid) returns void
language sql set search_path = '' as $$ select private.rostack_count_view(resource); $$;
revoke all on function public.rostack_count_view(uuid) from public, anon, authenticated;
grant execute on function public.rostack_count_view(uuid) to service_role;

commit;
