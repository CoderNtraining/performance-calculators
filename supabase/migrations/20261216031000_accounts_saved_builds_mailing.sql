-- BuildIQ accounts, saved builds, and shop mailing opt-ins.
-- This file is not applied by the app. Run it on the Supabase project Michael chooses.
-- Do not put a service-role key in the browser. Shop owner assignment is SQL, not a profile edit.

create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  -- Null for a customer. Set in the SQL editor to rowans-rides or strong-speed-works
  -- for that shop's owner. Clients cannot change this column.
  shop_slug text,
  created_at timestamptz not null default now(),
  constraint profiles_shop_slug_length check (shop_slug is null or char_length(shop_slug) between 1 and 80)
);

create table public.saved_builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  plan jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saved_builds_name_length check (char_length(btrim(name)) between 1 and 80)
);

create index saved_builds_user_id_idx on public.saved_builds (user_id);

create table public.mailing_list_optins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  shop_slug text not null,
  email text not null,
  consent_text text not null,
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  constraint mailing_list_optins_shop_slug_length check (char_length(btrim(shop_slug)) between 1 and 80),
  constraint mailing_list_optins_email_shape check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint mailing_list_optins_consent_length check (char_length(btrim(consent_text)) >= 12)
);

create index mailing_list_optins_shop_slug_idx on public.mailing_list_optins (shop_slug);
create index mailing_list_optins_user_id_idx on public.mailing_list_optins (user_id);

alter table public.profiles enable row level security;
alter table public.saved_builds enable row level security;
alter table public.mailing_list_optins enable row level security;
alter table public.profiles force row level security;
alter table public.saved_builds force row level security;
alter table public.mailing_list_optins force row level security;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger saved_builds_set_updated_at
  before update on public.saved_builds
  for each row execute function private.set_updated_at();

-- One-click unsubscribe for a visitor who is not signed in.
-- The token is the authorization. The function only stamps unsubscribed_at.
create or replace function private.unsubscribe_mailing_list(token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if token is null then
    return;
  end if;
  update public.mailing_list_optins
  set unsubscribed_at = now()
  where unsubscribe_token = token
    and unsubscribed_at is null;
end;
$$;

revoke all on function private.unsubscribe_mailing_list(uuid) from public;
grant execute on function private.unsubscribe_mailing_list(uuid) to anon, authenticated;

create or replace function public.unsubscribe_mailing_list(token uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.unsubscribe_mailing_list(token);
$$;

revoke all on function public.unsubscribe_mailing_list(uuid) from public;
grant execute on function public.unsubscribe_mailing_list(uuid) to anon, authenticated;

grant select on public.profiles to authenticated;

grant select, insert, update, delete on public.saved_builds to authenticated;

grant select, insert, update on public.mailing_list_optins to authenticated;
grant insert on public.mailing_list_optins to anon;

create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy saved_builds_select_own
  on public.saved_builds
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy saved_builds_insert_own
  on public.saved_builds
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy saved_builds_update_own
  on public.saved_builds
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy saved_builds_delete_own
  on public.saved_builds
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy mailing_list_select_own_or_shop
  on public.mailing_list_optins
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or shop_slug = (
      select p.shop_slug
      from public.profiles p
      where p.id = (select auth.uid())
        and p.shop_slug is not null
    )
  );

create policy mailing_list_insert_authenticated
  on public.mailing_list_optins
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy mailing_list_insert_anonymous
  on public.mailing_list_optins
  for insert
  to anon
  with check (user_id is null);

create policy mailing_list_update_own
  on public.mailing_list_optins
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
