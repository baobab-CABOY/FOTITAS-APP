-- 2026-12-30, owner: one library (Roll = cloud), a Trash, space per account, a ban removes the pictures.
-- Migration fotitas_v200_library. A picture = its files "<user>/<stem>.png|.src.webp|.src.jpg|.json" in the private bucket "cloud".
-- In the Trash = one row here; the files stay where they are for 30 days, so putting it back is instant. After that the function "library-clean" deletes the files
-- and the row stays as a note (purged_at), so that no phone sends the picture again.
create table public.library_trash (
  user_id uuid not null references auth.users(id) on delete cascade,
  stem text not null check (length(stem) between 1 and 200 and stem !~ '/'),
  deleted_at timestamptz not null default now(),
  purged_at timestamptz,
  why text not null default '',
  primary key (user_id, stem));
alter table public.library_trash enable row level security;
revoke all on public.library_trash from anon, authenticated;
grant select, delete on public.library_trash to authenticated;
grant insert (user_id, stem) on public.library_trash to authenticated;   -- the date and the rest are the server's
create policy "trash read own" on public.library_trash for select to authenticated using (user_id = (select auth.uid()));
create policy "trash put own" on public.library_trash for insert to authenticated with check (user_id = (select auth.uid()));
create policy "trash back own" on public.library_trash for delete to authenticated using (user_id = (select auth.uid()) and purged_at is null);

-- space: 10 MB, no limit for admins, another number (or none) for the accounts listed here
create table public.cloud_limits (user_id uuid primary key references auth.users(id) on delete cascade, max_bytes bigint, note text not null default '');
alter table public.cloud_limits enable row level security;
revoke all on public.cloud_limits from anon, authenticated;
create table public.app_info (id int primary key default 1 check (id = 1), min_build bigint not null default 0);
alter table public.app_info enable row level security;
revoke all on public.app_info from anon, authenticated;
insert into public.app_info values (1, 0);

create or replace function public.cloud_stem(n text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(split_part(n, '/', 2), '(\.src)?\.[A-Za-z0-9]+$', '') $$;
create or replace function public.cloud_limit() returns bigint language sql stable security definer set search_path = '' as $$   -- null = no limit
  select case when public.is_admin() then null when exists (select 1 from public.cloud_limits where user_id = auth.uid()) then (select max_bytes from public.cloud_limits where user_id = auth.uid()) else 10485760 end $$;
-- what is in the Trash does not count
create or replace function public.cloud_used() returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint from storage.objects o where o.bucket_id = 'cloud' and split_part(o.name, '/', 1) = auth.uid()::text
    and not exists (select 1 from public.library_trash t where t.user_id = auth.uid() and t.stem = public.cloud_stem(o.name)) $$;
-- … but it cannot be used as endless space: Trash included, at most 3 times the limit
create or replace function public.cloud_room() returns boolean language sql stable security definer set search_path = '' as $$
  select public.cloud_limit() is null or (public.cloud_used() < public.cloud_limit() and
    (select coalesce(sum((metadata->>'size')::bigint), 0) from storage.objects where bucket_id = 'cloud' and split_part(name, '/', 1) = auth.uid()::text) < 3 * public.cloud_limit()) $$;
create or replace function public.library_space() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('used', public.cloud_used(), 'limit', public.cloud_limit(), 'min_build', (select min_build from public.app_info where id = 1)) $$;
alter policy "cloud upload own" on storage.objects with check (
  bucket_id = 'cloud' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.cloud_room()) and public.cloud_name_ok(name));

-- "Delete for good": the app removes its own files, then leaves the note. Only for pictures whose files are really gone
create or replace function public.library_forget(stems text[]) returns int language plpgsql security definer set search_path = '' as $$
declare n int; begin
  update public.library_trash t set purged_at = now() where t.user_id = auth.uid() and t.purged_at is null and t.stem = any(stems)
    and not exists (select 1 from storage.objects o where o.bucket_id = 'cloud' and split_part(o.name, '/', 1) = auth.uid()::text and public.cloud_stem(o.name) = t.stem);
  get diagnostics n = row_count; return n; end $$;

-- a ban removes the shared posts too (before, they stayed without their picture)
create or replace function public.admin_ban_delete(u uuid) returns text language plpgsql security definer set search_path = 'public', 'auth', 'storage' as $$
declare paths text; nm text;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if exists (select 1 from public.admins where user_id = u) then raise exception 'Admins cannot be banned'; end if;
  select string_agg(concat_ws(',', image_path, gift_path), ',') into paths from public.posts where user_id = u;
  select coalesce(p.display, split_part(x.email, '@', 1)) into nm from auth.users x left join public.profiles p on p.user_id = x.id where x.id = u;
  if nm is not null then insert into public.banned_names (display) values (lower(nm)) on conflict do nothing; end if;
  delete from public.posts where user_id = u;
  delete from auth.users where id = u;
  return coalesce(paths, '');
end $$;

-- what may be deleted for good. Only the server asks (Edge Function library-clean), at most 500 at a time
create or replace function public.library_due() returns table (bucket text, name text) language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name from storage.objects o
  where split_part(o.name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and exists (select 1 from auth.users)
    and ((o.bucket_id = 'cloud' and exists (select 1 from public.library_trash t where t.user_id::text = split_part(o.name, '/', 1) and t.stem = public.cloud_stem(o.name) and t.deleted_at < now() - interval '30 days'))
      -- the account no longer exists (deleted or banned)
      or (o.bucket_id in ('cloud', 'cloud_trash', 'community') and not exists (select 1 from auth.users u where u.id::text = split_part(o.name, '/', 1))
          and (o.bucket_id <> 'community' or not exists (select 1 from public.posts p where p.image_path = o.name or p.gift_path = o.name))))   -- community: fotitas_v200b_library_due_shared
  limit 500 $$;
create or replace function public.library_swept() returns void language sql security definer set search_path = '' as $$
  update public.library_trash t set purged_at = now() where t.purged_at is null and t.deleted_at < now() - interval '30 days'
    and not exists (select 1 from storage.objects o where o.bucket_id = 'cloud' and split_part(o.name, '/', 1) = t.user_id::text and public.cloud_stem(o.name) = t.stem) $$;

revoke all on function public.cloud_stem(text), public.cloud_limit(), public.cloud_used(), public.cloud_room(), public.library_space(), public.library_forget(text[]), public.library_due(), public.library_swept(), public.admin_ban_delete(uuid) from public, anon, authenticated;
grant execute on function public.cloud_stem(text), public.cloud_limit(), public.cloud_used(), public.cloud_room(), public.library_space(), public.library_forget(text[]), public.admin_ban_delete(uuid) to authenticated;
grant execute on function public.library_due(), public.library_swept() to service_role;
-- nightly (fotitas_v200_library_nightly): pg_cron + pg_net, job 'library-clean', '17 8 * * *', calls the Edge Function library-clean with the public anon key
