-- SiteCheck Pro / AstroCheck Pro schema. Run in Supabase SQL editor or CLI.
create extension if not exists pgcrypto;
create table if not exists public.sitecheck_profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 email text not null, display_name text,
 role text not null default 'user' check(role in('user','admin')),
 status text not null default 'active' check(status in('active','suspended')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.sitecheck_check_runs(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.sitecheck_profiles(id) on delete cascade,
 domain text not null, url text, score int not null check(score between 0 and 100),
 grade text not null, counts jsonb not null default '{}', result jsonb,
 created_at timestamptz not null default now());
create index if not exists sitecheck_runs_user_created on public.sitecheck_check_runs(user_id,created_at desc);
create index if not exists sitecheck_runs_domain on public.sitecheck_check_runs(domain);
create table if not exists public.sitecheck_check_results(
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null references public.sitecheck_check_runs(id) on delete cascade,
 user_id uuid not null references public.sitecheck_profiles(id) on delete cascade,
 module text not null, findings jsonb not null default '[]',
 category_scores jsonb not null default '{}', created_at timestamptz not null default now());
create table if not exists public.sitecheck_user_preferences(
 user_id uuid primary key references public.sitecheck_profiles(id) on delete cascade,
 theme text not null default 'dark', branding jsonb not null default '{}',
 ai_enabled boolean not null default true, updated_at timestamptz not null default now());
create table if not exists public.sitecheck_admin_activity(
 id uuid primary key default gen_random_uuid(),
 admin_id uuid references public.sitecheck_profiles(id) on delete set null,
 action text not null, target text, detail jsonb not null default '{}',
 created_at timestamptz not null default now());
create or replace function public.sitecheck_is_admin() returns boolean
 language sql security definer set search_path=public stable as
 $$ select exists(select 1 from public.sitecheck_profiles where id=auth.uid() and role='admin' and status='active') $$;
create or replace function public.sitecheck_handle_new_user() returns trigger
 language plpgsql security definer set search_path=public as $$
begin
 insert into public.sitecheck_profiles(id,email,display_name) values(new.id,new.email,coalesce(new.raw_user_meta_data->>'display_name',split_part(new.email,'@',1)))
 on conflict(id) do nothing;
 insert into public.sitecheck_user_preferences(user_id) values(new.id) on conflict do nothing;
 return new;
end $$;
drop trigger if exists on_auth_user_created_sitecheck on auth.users;
create trigger on_auth_user_created_sitecheck after insert on auth.users
 for each row execute function public.sitecheck_handle_new_user();
alter table public.sitecheck_profiles enable row level security;
alter table public.sitecheck_check_runs enable row level security;
alter table public.sitecheck_check_results enable row level security;
alter table public.sitecheck_user_preferences enable row level security;
alter table public.sitecheck_admin_activity enable row level security;
-- profiles: own read/update (role/status cannot be self-changed via column grants below), admin read/update
drop policy if exists sitecheck_profiles_select on public.sitecheck_profiles;
create policy sitecheck_profiles_select on public.sitecheck_profiles for select using(id=auth.uid() or public.sitecheck_is_admin());
drop policy if exists sitecheck_profiles_update on public.sitecheck_profiles;
create policy sitecheck_profiles_update on public.sitecheck_profiles for update using(id=auth.uid() or public.sitecheck_is_admin()) with check(id=auth.uid() or public.sitecheck_is_admin());
revoke update on public.sitecheck_profiles from authenticated;
grant update(display_name,updated_at) on public.sitecheck_profiles to authenticated;
-- check data: owner only (admins use server API with service role after admin check)
drop policy if exists sitecheck_runs_all on public.sitecheck_check_runs;
create policy sitecheck_runs_all on public.sitecheck_check_runs for all using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists sitecheck_results_all on public.sitecheck_check_results;
create policy sitecheck_results_all on public.sitecheck_check_results for all using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists sitecheck_prefs_all on public.sitecheck_user_preferences;
create policy sitecheck_prefs_all on public.sitecheck_user_preferences for all using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists sitecheck_activity_admin on public.sitecheck_admin_activity;
create policy sitecheck_activity_admin on public.sitecheck_admin_activity for select using(public.sitecheck_is_admin());
-- To make first admin: update public.sitecheck_profiles set role='admin' where email='you@example.com';
-- Shared project: backfill profiles for pre-existing AstroPages auth users.
insert into public.sitecheck_profiles(id,email,display_name)
 select id,email,coalesce(raw_user_meta_data->>'display_name',split_part(email,'@',1)) from auth.users
 on conflict(id) do nothing;
insert into public.sitecheck_user_preferences(user_id)
 select id from public.sitecheck_profiles on conflict do nothing;
