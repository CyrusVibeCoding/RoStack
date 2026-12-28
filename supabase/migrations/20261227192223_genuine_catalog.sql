begin;

-- Preserve existing records and interactions while removing fixtures from public reads.
alter policy creators_public on public.creators using (not is_demo);
alter policy resources_public on public.resources using (
  status = 'published' and exists (
    select from public.creators c where c.id = creator_id and not c.is_demo
  )
);
alter policy follows_add on public.creator_follows with check (
  user_id = (select auth.uid()) and exists (
    select from public.creators c where c.id = creator_id and not c.is_demo
  )
);

create function public.rostack_published_counts(creator_ids uuid[])
returns table (creator_id uuid, resource_count bigint)
language sql stable set search_path = ''
as $$
  select r.creator_id, count(*)
  from public.resources r
  join public.creators c on c.id = r.creator_id
  where r.creator_id = any(creator_ids) and r.status = 'published' and not c.is_demo
  group by r.creator_id;
$$;
revoke all on function public.rostack_published_counts(uuid[]) from public;
grant execute on function public.rostack_published_counts(uuid[]) to anon, authenticated;

-- Earlier downloads were not measured. NULL keeps that history unknown.
alter table public.resources add column download_requests bigint check (download_requests >= 0);
alter table public.resources alter column download_requests set default 0;

create function public.rostack_count_download(resource uuid) returns void
language sql set search_path = ''
as $$
  update public.resources r set download_requests = coalesce(r.download_requests, 0) + 1
  where r.id = resource and r.status = 'published'
    and exists (select from public.creators c where c.id = r.creator_id and not c.is_demo)
    and exists (select from public.resource_files f where f.resource_id = r.id and f.kind = 'assets');
$$;
revoke all on function public.rostack_count_download(uuid) from public, anon, authenticated;
grant execute on function public.rostack_count_download(uuid) to service_role;

commit;
