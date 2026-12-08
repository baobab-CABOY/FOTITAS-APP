-- FOTITAS V1.7.3: personal Cloud + Admin / moderator tools. Additive only (nothing existing is dropped). Safe to re-run.
-- Applied to project licbayemstksbuuetezs on 2026-12-06 (owner approved) as migrations fotitas_v173_cloud_admin + fotitas_v173_admin_accounts_fix.
-- Checked: a non-admin is refused admin_accounts() and admin_ban(); bapou (only admin) sees all accounts.

-- 11. Admins. Nobody can add themselves from the app: rows are added here (SQL editor / migration) only.
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
drop policy if exists "admins read self" on public.admins;
create policy "admins read self" on public.admins for select to authenticated using (auth.uid() = user_id);
grant select on public.admins to authenticated;
-- first admin: the "bapou" account (owner, 2026-12-06)
insert into public.admins (user_id) select id from auth.users where email = 'bapou@users.baobab-caboy.github.io' on conflict do nothing;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 12. Bans: a banned user cannot post to Community; their message is shown when they sign in.
create table if not exists public.bans (
  user_id uuid primary key references auth.users on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  message text not null default '' check (char_length(message) <= 500),
  banned_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
alter table public.bans enable row level security;
drop policy if exists "bans read own or admin" on public.bans;
create policy "bans read own or admin" on public.bans for select to authenticated using (auth.uid() = user_id or public.is_admin());
grant select on public.bans to authenticated;   -- writes only through the admin_* functions below

-- posting: not when banned
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts for insert to authenticated
  with check (auth.uid() = user_id and likes = 0 and reports = 0 and hidden = false
              and not exists (select 1 from public.bans b where b.user_id = auth.uid()));
-- admins see everything (also hidden posts) and every report
drop policy if exists "posts read admin" on public.posts;
create policy "posts read admin" on public.posts for select to authenticated using (public.is_admin());
drop policy if exists "reports read admin" on public.reports;
create policy "reports read admin" on public.reports for select to authenticated using (public.is_admin());
-- admins can remove any community image file
drop policy if exists "community delete admin" on storage.objects;
create policy "community delete admin" on storage.objects for delete to authenticated using (bucket_id = 'community' and public.is_admin());

-- admins have no daily post limit
create or replace function public.posts_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.admins where user_id = new.user_id) then return new; end if;
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Daily post limit reached (30). Try again tomorrow.';
  end if;
  return new;
end $$;
revoke execute on function public.posts_limit() from public, anon, authenticated;

-- 13. Admin actions (each one checks is_admin())
create or replace function public.admin_unflag(p uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  delete from public.reports where post_id = p;
  update public.posts set reports = 0, hidden = false where id = p;
end $$;
create or replace function public.admin_hide(p uuid, h boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.posts set hidden = h where id = p;
end $$;
create or replace function public.admin_delete_post(p uuid) returns text language plpgsql security definer set search_path = public as $$
declare paths text;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select concat_ws(',', image_path, gift_path) into paths from public.posts where id = p;
  delete from public.posts where id = p;
  return paths;   -- the app removes these files from storage (policy "community delete admin")
end $$;
create or replace function public.admin_ban(u uuid, why text, msg text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if exists (select 1 from public.admins where user_id = u) then raise exception 'Admins cannot be banned'; end if;
  insert into public.bans (user_id, reason, message, banned_by) values (u, left(coalesce(why, ''), 300), left(coalesce(msg, ''), 500), auth.uid())
  on conflict (user_id) do update set reason = excluded.reason, message = excluded.message, banned_by = excluded.banned_by, created_at = now();
end $$;
create or replace function public.admin_unban(u uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  delete from public.bans where user_id = u;
end $$;
-- account list: no emails, only what moderation needs
create or replace function public.admin_accounts() returns table (
  user_id uuid, display text, created_at timestamptz, last_sign_in_at timestamptz, posts bigint, posts_24h bigint, posts_7d bigint, posts_30d bigint,
  cloud_bytes bigint, banned boolean, is_admin boolean
) language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
  select u.id, coalesce(p.display, split_part(u.email, '@', 1))::text, u.created_at, u.last_sign_in_at,
    (select count(*) from public.posts x where x.user_id = u.id),
    (select count(*) from public.posts x where x.user_id = u.id and x.created_at > now() - interval '1 day'),
    (select count(*) from public.posts x where x.user_id = u.id and x.created_at > now() - interval '7 days'),
    (select count(*) from public.posts x where x.user_id = u.id and x.created_at > now() - interval '30 days'),
    (select coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint from storage.objects o where o.bucket_id in ('cloud', 'community') and (storage.foldername(o.name))[1] = u.id::text),
    exists (select 1 from public.bans b where b.user_id = u.id),
    exists (select 1 from public.admins a where a.user_id = u.id)
  from auth.users u left join public.profiles p on p.user_id = u.id;
end $$;
revoke all on function public.admin_unflag(uuid), public.admin_hide(uuid, boolean), public.admin_delete_post(uuid), public.admin_ban(uuid, text, text),
  public.admin_unban(uuid), public.admin_accounts() from public, anon;
grant execute on function public.admin_unflag(uuid), public.admin_hide(uuid, boolean), public.admin_delete_post(uuid), public.admin_ban(uuid, text, text),
  public.admin_unban(uuid), public.admin_accounts() to authenticated;

-- 14. Personal Cloud: a private bucket, each user only sees their own folder. 50 MB each; admins unlimited.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cloud', 'cloud', false, 10485760, array['image/png', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/png', 'image/jpeg'];
create or replace function public.cloud_used() returns bigint language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum((metadata->>'size')::bigint), 0)::bigint from storage.objects where bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text;
$$;   -- only your own usage
revoke all on function public.cloud_used() from public, anon;
grant execute on function public.cloud_used() to authenticated;
drop policy if exists "cloud upload own" on storage.objects;
create policy "cloud upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text
              and (public.is_admin() or public.cloud_used() < 52428800));
drop policy if exists "cloud read own" on storage.objects;
create policy "cloud read own" on storage.objects for select to authenticated
  using (bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "cloud delete own" on storage.objects;
create policy "cloud delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text);
