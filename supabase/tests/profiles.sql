-- Run only against a disposable local Supabase database after the migration.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000101', 'profile-a@example.invalid', '{"username":"Fixture_A"}'),
  ('00000000-0000-4000-8000-000000000102', 'profile-b@example.invalid', '{"username":"fixture_b"}');

do $$
begin
  begin
    insert into auth.users (id, email, raw_user_meta_data)
      values ('00000000-0000-4000-8000-000000000103', 'duplicate@example.invalid', '{"username":" fixture_A "}');
    raise exception 'Duplicate normalized username was accepted';
  exception when unique_violation then
    null;
  end;

  if has_table_privilege('anon', 'public.profiles', 'SELECT')
    or has_table_privilege('authenticated', 'public.profiles', 'INSERT')
    or has_table_privilege('authenticated', 'public.profiles', 'DELETE')
    or has_column_privilege('authenticated', 'public.profiles', 'user_id', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.profiles', 'username', 'UPDATE')
    or has_column_privilege('authenticated', 'public.profiles', 'created_at', 'UPDATE')
    or has_function_privilege('authenticated', 'private.create_rostack_profile()', 'EXECUTE') then
    raise exception 'Unexpected profile privileges';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);

do $$
declare
  affected integer;
begin
  if (select array_agg(username) from public.profiles) is distinct from array['fixture_a'] then
    raise exception 'Profile read did not return exactly the owned normalized username';
  end if;

  update public.profiles set biography = 'Fixture update' where username = 'fixture_a';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'The own-row update did not succeed'; end if;

  update public.profiles set biography = 'Unexpected update' where username = 'fixture_b';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Another user profile was updated'; end if;
end;
$$;

rollback;
