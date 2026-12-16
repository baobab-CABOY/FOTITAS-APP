-- V1.8.1 community printer profiles (Connect your own printer → admin publishes → everyone gets it).
-- V1.8.4 fix (2026-12-15): renamed to public.printer_catalog. The name printer_profiles was already used by the
-- V1.7.3b lab submissions table (user_id, author, printer_name, profile, status), so this script could not run as written.
-- Run once in the Supabase SQL editor. The app works without it (the load is silent if the table is missing).
create table if not exists public.printer_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),      -- Bluetooth name prefix, e.g. "Q199E"
  label text not null default '' check (char_length(label) <= 80),
  drv text not null check (drv ~ '^[a-z0-9_]{2,20}$'),                  -- FOTITAS driver id (m02x, cat, m110, niimbot, ...)
  v text not null default '' check (char_length(v) <= 20),            -- driver variant
  w int not null default 384 check (w between 96 and 1280),
  dpi int not null default 203 check (dpi in (180, 200, 203, 300, 304)),
  note text not null default '' check (char_length(note) <= 200),
  report_id uuid references public.printer_reports(id) on delete set null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.printer_catalog enable row level security;
create policy "pp read approved" on public.printer_catalog for select using (approved or public.is_admin());
create policy "pp admin insert" on public.printer_catalog for insert to authenticated with check (public.is_admin());
create policy "pp admin update" on public.printer_catalog for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "pp admin delete" on public.printer_catalog for delete to authenticated using (public.is_admin());
grant select on public.printer_catalog to anon, authenticated; grant insert, update, delete on public.printer_catalog to authenticated;
