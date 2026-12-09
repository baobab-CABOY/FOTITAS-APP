-- FOTITAS Dec 8: printer profiles sent from the Printer protocol lab, for admin review. Additive. Migration: fotitas_v173b_printer_profiles.
create table if not exists public.printer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author text not null default '' check (char_length(author) <= 32),
  name text not null check (char_length(name) between 1 and 60),
  printer_name text not null default '' check (char_length(printer_name) <= 60),
  profile jsonb not null check (pg_column_size(profile) <= 8000),
  note text not null default '' check (char_length(note) <= 1000),
  status text not null default 'new' check (status in ('new', 'reviewed', 'added', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.printer_profiles enable row level security;
drop policy if exists "pp insert own" on public.printer_profiles;
create policy "pp insert own" on public.printer_profiles for insert to authenticated with check (auth.uid() = user_id and status = 'new' and not exists (select 1 from public.bans b where b.user_id = auth.uid()));
drop policy if exists "pp read own or admin" on public.printer_profiles;
create policy "pp read own or admin" on public.printer_profiles for select to authenticated using (auth.uid() = user_id or public.is_admin());
drop policy if exists "pp admin update" on public.printer_profiles;
create policy "pp admin update" on public.printer_profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.printer_profiles to authenticated; grant update (status) on public.printer_profiles to authenticated;
