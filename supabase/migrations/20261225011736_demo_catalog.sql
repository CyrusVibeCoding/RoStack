begin;

create function public.rostack_prepare(entry jsonb, manifest jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  draft public.resources := jsonb_populate_record(null::public.resources, entry);
begin
  perform 1 from public.creators where id = draft.creator_id and not is_demo for update;
  if not found then raise exception 'Developer profile required'; end if;
  if (select count(*) from public.resources where creator_id = draft.creator_id and status = 'draft'
    and created_at > now() - interval '1 day') >= 10 then raise exception 'Draft limit reached'; end if;
  insert into public.resources (id,slug,creator_id,title,description,category,type,difficulty,tags,prompt,credits,ownership_confirmed)
  values (draft.id,draft.slug,draft.creator_id,draft.title,draft.description,draft.category,draft.type,draft.difficulty,
    draft.tags,nullif(draft.prompt,''),nullif(draft.credits,''),true);
  insert into public.resource_files (id,resource_id,kind,position,original_name,object_path,mime_type,byte_size)
  select id,draft.id,kind,position,original_name,object_path,mime_type,byte_size
  from jsonb_populate_recordset(null::public.resource_files, manifest)
  where object_path like draft.creator_id::text || '/' || draft.id::text || '/' || id::text || '.%';
  if not found or not exists (select from public.resource_files where resource_id = draft.id and kind = 'images') then
    raise exception 'At least one preview image is required';
  end if;
end;
$$;
revoke all on function public.rostack_prepare(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.rostack_prepare(jsonb,jsonb) to service_role;

-- This migration retains the upload RPC at its original version.
commit;
