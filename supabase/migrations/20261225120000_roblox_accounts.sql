begin;

-- Verified Roblox identities. Rows are written only by the server after a Roblox OAuth exchange,
-- so a user can read or unlink their own link but can never claim someone else's Roblox account.
create table public.roblox_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  roblox_user_id bigint not null unique check (roblox_user_id > 0),
  username text not null check (char_length(username) between 1 and 32),
  display_name text not null check (char_length(display_name) between 1 and 64),
  avatar_url text check (avatar_url ~ '^https://' and char_length(avatar_url) <= 2048),
  roblox_created_at timestamptz,
  linked_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.roblox_accounts enable row level security;
revoke all on public.roblox_accounts from public, anon, authenticated;
grant select, delete on public.roblox_accounts to authenticated;
grant select, insert, update, delete on public.roblox_accounts to service_role;

create policy roblox_accounts_read_own on public.roblox_accounts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy roblox_accounts_unlink_own on public.roblox_accounts for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
