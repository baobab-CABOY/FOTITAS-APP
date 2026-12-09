-- FOTITAS V1.7.6 (Dec 9b): Vote ideas + pictures + attached settings, user challenges, printer reports. Applied 2026-12-09 as migration fotitas_v176_ideas_challenges_reports.
alter table public.suggestions add column if not exists images text[] not null default '{}' check (cardinality(images) <= 4);
alter table public.suggestions add column if not exists jump jsonb check (jump is null or pg_column_size(jump) <= 4000);
alter table public.suggestions drop constraint if exists suggestions_category_check;
alter table public.suggestions add constraint suggestions_category_check check (category in ('mods','bugs','printers','improvements','misc','community','ideas'));
create table if not exists public.user_challenges (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author text not null default '' check (char_length(author) <= 32), title text not null check (char_length(title) between 3 and 80), body text not null default '' check (char_length(body) <= 500),
  jump jsonb check (jump is null or pg_column_size(jump) <= 4000), is_public boolean not null default true, done_at timestamptz, hidden boolean not null default false, created_at timestamptz not null default now());
alter table public.user_challenges enable row level security;
create policy "uc insert own" on public.user_challenges for insert to authenticated with check (auth.uid() = user_id and hidden = false and not exists (select 1 from public.bans b where b.user_id = auth.uid()));
create policy "uc read" on public.user_challenges for select to authenticated using (auth.uid() = user_id or (is_public and not hidden) or public.is_admin());
create policy "uc update own" on public.user_challenges for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id and hidden = false);
create policy "uc delete own or admin" on public.user_challenges for delete to authenticated using (auth.uid() = user_id or public.is_admin());
grant select, insert, update, delete on public.user_challenges to authenticated;
create table if not exists public.printer_reports (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author text not null default '' check (char_length(author) <= 32), contact text not null default '' check (char_length(contact) <= 120), printer_name text not null default '' check (char_length(printer_name) <= 80),
  report text not null check (char_length(report) <= 60000), status text not null default 'new' check (status in ('new','talking','solved','closed')), created_at timestamptz not null default now());
alter table public.printer_reports enable row level security;
create policy "pr insert own" on public.printer_reports for insert to authenticated with check (auth.uid() = user_id and status = 'new');
create policy "pr read own or admin" on public.printer_reports for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy "pr admin update" on public.printer_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.printer_reports to authenticated; grant update (status) on public.printer_reports to authenticated;
