import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const root = process.cwd();
const sql = (query) => db.exec(query);
const q = async (query) => (await db.query(query)).rows;
const ids = {
  alice: "10000000-0000-4000-8000-000000000001",
  bob: "10000000-0000-4000-8000-000000000002",
  draft: "20000000-0000-4000-8000-000000000001",
  image: "30000000-0000-4000-8000-000000000001",
  asset: "30000000-0000-4000-8000-000000000002",
};
const path = (kind) => `${ids.alice}/${ids.draft}/${ids[kind]}.${kind === "image" ? "png" : "zip"}`;

await sql(`
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(
  id uuid primary key, raw_user_meta_data jsonb,
  email_confirmed_at timestamptz, created_at timestamptz default now()
);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon,authenticated,service_role;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text references storage.buckets(id),name text,owner_id text,metadata jsonb,primary key(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated,service_role;
grant all on storage.objects to anon,authenticated,service_role;
create policy other_storage_policy on storage.objects for all to anon,authenticated using (true) with check (true);
`);
for (const name of (await readdir(join(root, "supabase/migrations"))).sort()) {
  console.log("Applying " + name);
  await sql(await readFile(join(root, "supabase/migrations", name), "utf8"));
}

async function role(name, account = "") {
  await sql(`reset role; select set_config('request.jwt.claim.sub','${account}',false); set role ${name};`);
}
const account = async (name) => role("authenticated", ids[name]);
const count = async (from) => (await q("select count(*)::int as n from " + from))[0].n;
const rejects = (query, expected = /permission denied|row-level security|violates/i) => assert.rejects(() => sql(query), expected);

await sql(`insert into auth.users(id,raw_user_meta_data) values ('${ids.alice}','{"username":"alice"}'), ('${ids.bob}','{"username":"bob"}');`);
await role("anon");
assert.equal(await count("public.resources"), 0);
assert.equal(await count("public.creators"), 0);
await rejects("select * from public.profiles");
await rejects("select account_id from public.creators");
await rejects("select * from public.resource_reports");
assert.equal(await count("storage.objects"), 0);

await sql("reset role;");
await sql(`
  insert into public.creators (id, username, name, is_demo, verified)
  values ('00000000-0000-4000-8000-000000000001', 'catalog_fixture', 'Catalog fixture', true, true);
  insert into public.resources (creator_id, slug, title, description, category, type, difficulty, ownership_confirmed, status, published_at)
  values ('00000000-0000-4000-8000-000000000001', 'catalog-fixture', 'Catalog fixture', 'This fixture models an older database.', 'templates', 'Template', 'Beginner', true, 'published', now());
`);
await role("anon");
assert.equal(await count("public.creators"), 0);
assert.equal(await count("public.resources"), 0);
await role("service_role");
assert.equal(await count("public.creators where is_demo"), 1);
assert.equal(await count("public.resources where slug='catalog-fixture'"), 1);

await account("alice");
assert.equal(await count("public.profiles"), 1);
await sql("update public.profiles set display_name='Alice',discipline='Builder',onboarding_complete=true;");
assert.equal(await count("public.creators where username='alice'"), 1);
await rejects(`update public.profiles set user_id='${ids.bob}'`);
assert.equal((await q(`update public.profiles set display_name='Blocked' where user_id='${ids.bob}' returning username`)).length, 0);
await rejects(`insert into private.rostack_administrators (user_id) values ('${ids.alice}')`);
assert.deepEqual(await q("select public.rostack_is_admin() as admin"), [{ admin: false }]);
await rejects(`select public.rostack_publish('${ids.draft}','${ids.alice}')`);

await account("bob");
await sql("update public.profiles set display_name='Bob',onboarding_complete=true;");
await role("service_role");
await sql(`select public.rostack_prepare(
 '{"id":"${ids.draft}","slug":"test-resource","creator_id":"${ids.alice}","title":"Test resource","description":"Sample description long enough for the resource","category":"templates","type":"Template","difficulty":"Beginner","tags":["Test"]}',
 '[{"id":"${ids.image}","kind":"images","position":0,"original_name":"test.png","object_path":"${path("image")}","mime_type":"image/png","byte_size":32},
 {"id":"${ids.asset}","kind":"assets","position":0,"original_name":"test.zip","object_path":"${path("asset")}","mime_type":"application/octet-stream","byte_size":64}]');`);
await rejects(`select public.rostack_publish('${ids.draft}','${ids.alice}')`, /Upload incomplete/);

await account("bob");
assert.equal(await count("public.resources where slug='test-resource'"), 0);
await rejects(`insert into storage.objects values ('rostack-images','${path("image")}','${ids.bob}','{}')`);
await account("alice");
await rejects(`insert into storage.objects values ('rostack-images','${path("image")}extra','${ids.alice}','{}')`);
await sql(`insert into storage.objects values
 ('rostack-images','${path("image")}','${ids.alice}','{"size":32,"mimetype":"image/png"}'),
 ('rostack-assets','${path("asset")}','${ids.alice}','{"size":64,"mimetype":"application/octet-stream"}');`);
assert.equal(await count("storage.objects"), 0);
await rejects("update public.resources set status='published' where slug='test-resource'");
await role("service_role");
assert.deepEqual(await q(`select public.rostack_publish('${ids.draft}','${ids.alice}') as slug`), [{ slug: "test-resource" }]);

await account("bob");
assert.equal(await count("public.resources where slug='test-resource'"), 1);
assert.deepEqual(await q(`select resource_count::int as n from public.rostack_published_counts(array['${ids.alice}'::uuid])`), [{ n: 1 }]);
await rejects(`select public.rostack_count_download('${ids.draft}')`);
await role("service_role");
await sql(`select public.rostack_count_download('${ids.draft}');`);
await account("bob");
assert.equal(await count("public.resources where slug='test-resource' and download_requests=1"), 1);
assert.equal((await q("update public.resources set title='Blocked title' where slug='test-resource' returning id")).length, 0);
await rejects("select object_path from public.resource_files");
await sql(`
insert into public.resource_likes (resource_id) values ('${ids.draft}');
insert into public.resource_bookmarks (resource_id) values ('${ids.draft}');
insert into public.resource_comments (resource_id,body) values ('${ids.draft}','Great work!');
insert into public.creator_follows (creator_id) values ('${ids.alice}');
insert into public.resource_reports (resource_id,reason,details) values ('${ids.draft}','spam','Please review.');
`);
await rejects(`insert into public.resource_likes (resource_id) values ('${ids.draft}')`, /duplicate/i);
await rejects("update public.resource_reports set status='resolved'");
assert.equal(await count("public.resource_reports"), 1);

await account("alice");
assert.equal(await count("public.resource_bookmarks"), 0);
assert.equal(await count("public.resource_reports"), 0);
assert.equal(await count("public.resource_comments"), 1);
assert.equal(await count("public.resources where id = '" + ids.draft + "' and likes=1 and saves=1"), 1);
await rejects(`select public.rostack_moderate('${ids.alice}','${ids.draft}',null,'hide','attempt')`);
await role("service_role");
await rejects(`select public.rostack_moderate('${ids.alice}','${ids.draft}',null,'hide','attempt')`, /Administrator access required/);

await sql("reset role;");
await sql(`insert into private.rostack_administrators (user_id) values ('${ids.alice}');`);
await account("alice");
assert.deepEqual(await q("select public.rostack_is_admin() as admin"), [{ admin: true }]);
const [{ id: report }] = await q("select id from public.resource_reports");
await role("service_role");
await sql(`select public.rostack_moderate('${ids.alice}','${ids.draft}','${report}','hide','Review complete.');`);
await account("bob");
assert.equal(await count("public.resources where slug='test-resource'"), 0);
assert.equal(await count("public.resource_comments"), 0);
assert.equal(await count("public.resource_reports where status='resolved'"), 1);
await role("anon");
assert.equal(await count("public.resource_files"), 0);
await role("service_role");
await sql(`select public.rostack_moderate('${ids.alice}','${ids.draft}',null,'restore','Issue addressed.');`);
await sql("reset role;");
assert.equal(await count("private.rostack_moderation_audit"), 2);
await account("bob");
assert.equal(await count("public.resources where slug='test-resource'"), 1);
await sql(`delete from public.resource_likes where resource_id='${ids.draft}'; delete from public.creator_follows where creator_id='${ids.alice}';`);
assert.equal(await count("public.resources where id = '" + ids.draft + "' and likes=0"), 1);
assert.equal(await count("public.creators where id = '" + ids.alice + "' and followers=0"), 1);

await sql("update public.profiles set username='bob_new', specialties='Modeling';");
assert.equal(await count("public.creators where username='bob_new' and specialties='Modeling' and member_since is not null"), 1);
await rejects("update public.profiles set username='alice'", /unique/i);
await rejects("insert into public.creator_posts(body,resource_id) values ('Foreign resource','" + ids.draft + "')");
await sql("insert into public.creator_posts(body) values ('Update');");
await account("alice");
assert.equal((await q("delete from public.creator_posts returning id")).length, 0);
await sql("insert into public.post_likes(post_id) select id from public.creator_posts; insert into public.post_comments(post_id,body) select id,'Reply' from public.creator_posts;");
assert.equal(await count("public.creator_posts where likes=1"), 1);
await rejects("insert into public.post_likes(post_id) select id from public.creator_posts", /unique/i);
await sql("delete from public.post_likes;");
assert.equal(await count("public.creator_posts where likes=0"), 1);

const signup = "10000000-0000-4000-8000-000000000003";
const confirmedSignup = "10000000-0000-4000-8000-000000000004";
const signupTarget = "0dc64bc6-46ce-4fbf-965a-8e294fdefeeb";
await sql(`
  reset role;
  insert into auth.users (id, raw_user_meta_data, email_confirmed_at)
    values ('${signupTarget}', '{"username":"renamed_signup_target"}', now());
  update public.profiles set onboarding_complete = true where user_id = '${signupTarget}';
  update auth.users set email_confirmed_at = now() where id = '${ids.bob}';
  insert into auth.users (id, raw_user_meta_data) values ('${signup}', '{"username":"signup"}');
`);
assert.equal(await count("public.creator_follows"), 0);
await sql(`
  update auth.users set email_confirmed_at = now() where id = '${signup}';
  insert into auth.users (id, raw_user_meta_data, email_confirmed_at)
    values ('${confirmedSignup}', '{"username":"confirmed_signup"}', now());
`);
assert.equal(await count("public.creators where id in ('" + signup + "','" + confirmedSignup + "')"), 0);
assert.equal(await count("public.creators where username = 'renamed_signup_target' and followers = 2"), 1);

await role("authenticated", confirmedSignup);
assert.equal(await count("public.creator_follows where creator_id = '" + signupTarget + "'"), 1);
await rejects(`insert into public.creator_follows (creator_id) values ('${ids.bob}')`);
await sql(`
  delete from public.creator_follows where creator_id = '${signupTarget}';
  update public.profiles set onboarding_complete = true;
`);
assert.equal(await count("public.creators where id = '" + confirmedSignup + "' and following = 0"), 1);

await role("authenticated", signup);
await sql("update public.profiles set onboarding_complete = true;");
assert.equal(await count("public.creators where id = '" + signup + "' and following = 1"), 1);
await rejects(`insert into public.creator_follows (creator_id) values ('${signupTarget}')`, /duplicate/i);
await rejects(`insert into public.creator_follows (creator_id) values ('${signup}')`, /check constraint/i);
await sql(`
  delete from public.creator_follows where creator_id = '${signupTarget}';
  reset role;
  update auth.users set email_confirmed_at = now() where id in ('${signup}', '${confirmedSignup}');
`);
assert.equal(await count("public.creator_follows"), 0);
assert.equal(await count("public.creators where id = '" + signup + "' and following = 0"), 1);
assert.equal(await count("public.creators where id = '" + signupTarget + "' and followers = 0"), 1);

console.log("Passed empty catalog, account isolation, storage ownership, publishing, social state, reports and moderation.");
await db.close();
