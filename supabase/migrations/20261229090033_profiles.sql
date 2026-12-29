begin;
create table public.profiles (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 display_name text check (char_length(trim(display_name)) between 1 and 80),
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, insert(display_name), update(display_name) on public.profiles to authenticated;
create policy own_profile_read on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy own_profile_create on public.profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy own_profile_edit on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
commit;
