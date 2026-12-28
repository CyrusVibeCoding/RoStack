begin;

alter table public.resources
  drop constraint resources_category_check,
  add column legacy_category text,
  add column listing_kind text not null default 'resource',
  add column skill_info jsonb,
  add column skill_preview jsonb,
  add column edit_target uuid,
  add column revision integer not null default 1,
  add column edit_applied boolean not null default false;
alter table public.resource_files add column origin_id uuid;
create policy files_of_own_listing on public.resource_files for select to authenticated using (
  exists(select from public.resources r where r.id=resource_id and r.creator_id=(select auth.uid()))
);
-- Clients may upload a reserved object once. Only the service can replace or remove it.
create policy rostack_immutable_upload on storage.objects as restrictive for update to authenticated
  using (bucket_id not in ('rostack-assets','rostack-images','rostack-videos'))
  with check (bucket_id not in ('rostack-assets','rostack-images','rostack-videos'));
create policy rostack_immutable_delete on storage.objects as restrictive for delete to authenticated
  using (bucket_id not in ('rostack-assets','rostack-images','rostack-videos'));


-- Keep the original category even after the creator resolves an ambiguous listing.
-- Old clients can still finish an in-flight edit or upload during rollout.
create function private.rostack_normalize_category() returns trigger language plpgsql set search_path='' as $$
begin
  if new.listing_kind='resource' and new.category in
    ('ui-design','3d-models','vfx-artist','animator','scripting','game-systems','gfx-artist','builder','ai-prompts','game-designer') then
    new.legacy_category := coalesce(new.legacy_category,new.category);
    new.category := case new.category
      when 'ui-design' then 'ui' when '3d-models' then 'models'
      when 'vfx-artist' then 'vfx' when 'animator' then 'animations'
      when 'scripting' then 'scripts-systems' when 'game-systems' then 'scripts-systems'
      when 'gfx-artist' then 'graphics'
      else case when new.type='Template' then 'templates' else 'pending' end end;
  end if;
  return new;
end;
$$;
revoke all on function private.rostack_normalize_category() from public,anon,authenticated;
create trigger normalize_resource_category before insert or update of category on public.resources
for each row execute function private.rostack_normalize_category();
update public.resources set legacy_category=category,category=category;

alter table public.resources add constraint resources_library_category check (
  (listing_kind = 'resource' and skill_info is null and edit_target is null and
    (category in ('ui','models','maps','vfx','animations','scripts-systems','audio','graphics','templates')
      or (category = 'pending' and legacy_category is not null)))
  or (listing_kind = 'skill' and skill_info is not null and
    category in ('agent-skills','obsidian-vaults','agent-instructions','workflows','knowledge-packs'))
);
-- Skill metadata and package replacements are committed together by the service.
alter policy resources_edit_owned on public.resources using (
  listing_kind='resource' and creator_id=(select auth.uid())
) with check (listing_kind='resource' and creator_id=(select auth.uid()));
create or replace function public.rostack_published_counts(creator_ids uuid[])
returns table (creator_id uuid, resource_count bigint) language sql stable set search_path='' as $$
  select r.creator_id, count(*) from public.resources r join public.creators c on c.id=r.creator_id
  where r.creator_id=any(creator_ids) and r.status='published' and r.listing_kind='resource' and not c.is_demo
  group by r.creator_id;
$$;
create index rostack_library_published on public.resources(listing_kind,published_at desc,id) where status='published';
create or replace function public.rostack_prepare(entry jsonb, manifest jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  draft public.resources := jsonb_populate_record(null::public.resources, entry);
begin
  perform 1 from public.creators where id = draft.creator_id and not is_demo for update;
  if not found then raise exception 'Developer profile required'; end if;
  if (select count(*) from public.resources where creator_id = draft.creator_id and status = 'draft'
    and not edit_applied and created_at > now() - interval '1 day') >= 10 then raise exception 'Draft limit reached'; end if;
  if draft.edit_target is not null and not exists (
    select from public.resources where id = draft.edit_target and creator_id = draft.creator_id
      and listing_kind = 'skill' and status <> 'draft' and revision = draft.revision
  ) then raise exception 'This skill has changed. Reload before editing.'; end if;
  insert into public.resources (id,slug,creator_id,title,description,category,type,difficulty,tags,prompt,credits,ownership_confirmed,listing_kind,skill_info,edit_target,revision)
  values (draft.id,draft.slug,draft.creator_id,draft.title,draft.description,draft.category,draft.type,draft.difficulty,
    draft.tags,nullif(draft.prompt,''),nullif(draft.credits,''),true,coalesce(draft.listing_kind,'resource'),draft.skill_info,draft.edit_target,coalesce(draft.revision,1));
  insert into public.resource_files (id,resource_id,kind,position,original_name,object_path,mime_type,byte_size)
  select id,draft.id,kind,position,original_name,object_path,mime_type,byte_size
  from jsonb_populate_recordset(null::public.resource_files, manifest)
  where object_path like draft.creator_id::text || '/' || draft.id::text || '/' || id::text || '.%';
  if coalesce(draft.listing_kind,'resource') = 'resource' and not exists (select from public.resource_files where resource_id = draft.id and kind = 'images') then
    raise exception 'At least one preview image is required';
  end if;
end;
$$;

-- Files are validated against immutable draft objects before the service calls this transaction.
create function public.rostack_finish_skill(draft_id uuid, actor uuid, preview jsonb) returns text
language plpgsql set search_path = '' as $$
declare
  d public.resources%rowtype;
  target public.resources%rowtype;
  asset_name text;
begin
  select * into strict d from public.resources where id=draft_id and creator_id=actor and listing_kind='skill' for update;
  if d.status='published' then return d.slug; end if;
  if d.status <> 'draft' or d.created_at <= now()-interval '1 day' then raise exception 'Draft unavailable'; end if;
  if d.edit_target is not null then
    select * into strict target from public.resources where id=d.edit_target and creator_id=actor and listing_kind='skill' and status<>'draft' for update;
    if d.edit_applied then return target.slug; end if;
    if target.revision <> d.revision then raise exception 'This skill changed. Reload before editing.'; end if;
  end if;
  if exists (select from public.resource_files f where f.resource_id=d.id and not exists (
    select from storage.objects o where o.bucket_id='rostack-'||f.kind and o.name=f.object_path
      and o.owner_id=actor::text and o.metadata->>'size'=f.byte_size::text and o.metadata->>'mimetype'=f.mime_type
  )) then raise exception 'Upload incomplete or invalid'; end if;
  select original_name into asset_name from public.resource_files where resource_id=d.id and kind='assets';
  if asset_name is not null and preview is null then raise exception 'Package inspection required'; end if;
  if asset_name is null and target.id is not null then
    select original_name into asset_name from public.resource_files where resource_id=target.id and kind='assets';
  end if;
  if asset_name is null or (d.category='obsidian-vaults' and lower(asset_name) not like '%.zip') then
    raise exception 'A valid package is required'; end if;
  if target.id is null then
    update public.resources set status='published',published_at=now(),skill_preview=preview where id=d.id;
    return d.slug;
  end if;

  -- Replace only the file groups supplied in the edit. Preserve the listing and all social history.
  delete from public.resource_files old where old.resource_id=target.id and exists
    (select from public.resource_files incoming where incoming.resource_id=d.id and incoming.kind=old.kind);
  update public.resource_files set resource_id=target.id,origin_id=d.id where resource_id=d.id;
  update public.resources set title=d.title,description=d.description,category=d.category,tags=d.tags,
    credits=d.credits,skill_info=d.skill_info,skill_preview=coalesce(preview,target.skill_preview),revision=revision+1
    where id=target.id;
  update public.resources set edit_applied=true where id=d.id;
  return target.slug;
end;
$$;
revoke all on function public.rostack_finish_skill(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.rostack_finish_skill(uuid,uuid,jsonb) to service_role;

-- The manifest and retirement records change in the same transaction. Failed Storage
-- removals can be retried without reviving a listing or deleting its replacement.
create table private.rostack_retired_files (
  path text primary key, kind text not null, owner_id uuid not null
);
alter table private.rostack_retired_files enable row level security;
create function private.rostack_retire_file() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  insert into private.rostack_retired_files values(old.object_path,old.kind,split_part(old.object_path,'/',1)::uuid)
  on conflict do nothing;
  return old;
end;
$$;
revoke all on function private.rostack_retire_file() from public,anon,authenticated;
create trigger retire_rostack_file after delete on public.resource_files for each row execute function private.rostack_retire_file();
create function public.rostack_retired_files(actor uuid, removed text[]) returns table(path text, kind text)
language plpgsql set search_path='' as $$
begin
  delete from private.rostack_retired_files f where f.owner_id=actor and f.path=any(removed);
  return query select f.path,f.kind from private.rostack_retired_files f where f.owner_id=actor order by f.path limit 100;
end;
$$;
grant select,delete on private.rostack_retired_files to service_role;
revoke all on function public.rostack_retired_files(uuid,text[]) from public,anon,authenticated;
grant execute on function public.rostack_retired_files(uuid,text[]) to service_role;

commit;
