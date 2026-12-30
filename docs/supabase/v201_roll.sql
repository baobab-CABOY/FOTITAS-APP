-- 2026-12-30, owner: the Roll has photos (Raw) and prints. Migration fotitas_v201_roll. Only adds things; older apps do not notice.
-- One row per picture of the Roll: what it is, the photo(s) it was made from, the mods and tags. The files stay in the private bucket "cloud" (v200_library.sql).
-- A photo = "<uuid>_<time>__raw": .src.webp|jpg = the photo (SD or HD), .webp|.jpg = its small view. A print = .png (its dots) + .json (every setting), + .src when a mod made its picture.
create table public.library_meta (
  user_id uuid not null references auth.users(id) on delete cascade,
  stem text not null check (length(stem) between 1 and 200 and stem !~ '/'),
  kind text not null check (kind in ('raw', 'print')),
  raws text[] not null default '{}' check (cardinality(raws) <= 12 and length(array_to_string(raws, ',')) <= 2500),
  plain boolean not null default false,          -- the print was made from the photo itself, without a mod in between
  ph text check (length(ph) <= 80),              -- name of the photo's content: the same photo is stored once
  mods text[] not null default '{}' check (cardinality(mods) <= 40 and length(array_to_string(mods, ',')) <= 1500),
  tags text[] not null default '{}' check (cardinality(tags) <= 30 and length(array_to_string(tags, ',')) <= 900),
  label text not null default '' check (length(label) <= 80),
  w int, h int,
  made_at timestamptz not null default now(),
  primary key (user_id, stem));
alter table public.library_meta enable row level security;
revoke all on public.library_meta from anon, authenticated;
grant select, insert, update, delete on public.library_meta to authenticated;
create policy "meta own" on public.library_meta for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- SD or HD: by account type (member, contributor, team, or admin = HD)
create or replace function public.cloud_quality() returns text language sql stable security definer set search_path = '' as $$
  select case when public.is_admin() or exists (select 1 from public.profiles p where p.user_id = auth.uid() and p.tier in ('member', 'contributor', 'team')) then 'hd' else 'sd' end $$;
create or replace function public.library_space() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('used', public.cloud_used(), 'limit', public.cloud_limit(), 'quality', public.cloud_quality(), 'min_build', (select min_build from public.app_info where id = 1)) $$;
revoke all on function public.cloud_quality() from public, anon, authenticated;
grant execute on function public.cloud_quality() to authenticated;
-- an HD photo is bigger than 2 MB
update storage.buckets set file_size_limit = 10485760 where id = 'cloud';

-- deleted for good: its row goes too
create or replace function public.library_forget(stems text[]) returns int language plpgsql security definer set search_path = '' as $$
declare n int; begin
  update public.library_trash t set purged_at = now() where t.user_id = auth.uid() and t.purged_at is null and t.stem = any(stems)
    and not exists (select 1 from storage.objects o where o.bucket_id = 'cloud' and split_part(o.name, '/', 1) = auth.uid()::text and public.cloud_stem(o.name) = t.stem);
  get diagnostics n = row_count;
  delete from public.library_meta m using public.library_trash t where m.user_id = auth.uid() and t.user_id = m.user_id and t.stem = m.stem and t.purged_at is not null;
  return n; end $$;
create or replace function public.library_swept() returns void language sql security definer set search_path = '' as $$
  update public.library_trash t set purged_at = now() where t.purged_at is null and t.deleted_at < now() - interval '30 days'
    and not exists (select 1 from storage.objects o where o.bucket_id = 'cloud' and split_part(o.name, '/', 1) = t.user_id::text and public.cloud_stem(o.name) = t.stem);
  delete from public.library_meta m using public.library_trash t where t.user_id = m.user_id and t.stem = m.stem and t.purged_at is not null $$;
revoke all on function public.library_forget(text[]), public.library_swept() from public, anon, authenticated;
grant execute on function public.library_forget(text[]) to authenticated;
grant execute on function public.library_swept() to service_role;

-- an app from before the Roll page would store the dots of a print as its photo, so it must not send any more.
-- It can still put a photo in the Trash while prints use it (30 days to put it back); prints keep their dots.
-- So: apply this file only when V1.12.0 is live.
update public.app_info set min_build = 20261231 where id = 1;
