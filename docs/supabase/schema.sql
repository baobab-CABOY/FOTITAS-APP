-- FOTITAS cloud (Supabase) schema, V1.5.0. Paste the whole file into Supabase → SQL Editor → Run. Safe to re-run.
-- Everything is protected by Row Level Security: the public key in the app can only do what these policies allow.
-- Applied to project licbayemstksbuuetezs on 2026-12-01 via the Supabase connector (migrations fotitas_v150_cloud, _revoke_trigger_fns, _grants).

-- 1. Display names (shown on community posts; never the email)
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  display text not null check (char_length(display) between 1 and 32),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles own" on public.profiles;
create policy "profiles own" on public.profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Settings that follow you to any device (one row per user)
create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
drop policy if exists "settings own" on public.settings;
create policy "settings own" on public.settings for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. Community posts (images live in the storage bucket "community")
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  gallery text not null check (gallery in ('art', 'gift', 'gathering')),
  author text not null check (char_length(author) between 1 and 32),
  caption text not null default '' check (char_length(caption) <= 120),
  settings text not null default '' check (char_length(settings) <= 300),
  image_path text not null,
  gift_path text,
  likes int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_gallery_created on public.posts (gallery, created_at desc);
alter table public.posts enable row level security;
drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select using (not hidden or auth.uid() = user_id);
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts for insert to authenticated
  with check (auth.uid() = user_id and likes = 0 and reports = 0 and hidden = false);
drop policy if exists "posts delete own" on public.posts;
create policy "posts delete own" on public.posts for delete to authenticated using (auth.uid() = user_id);
-- no update policy: counters are changed only by the triggers below

-- simple flood limit: 30 posts per user per day
create or replace function public.posts_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Daily post limit reached (30). Try again tomorrow.';
  end if;
  return new;
end $$;
drop trigger if exists posts_limit on public.posts;
create trigger posts_limit before insert on public.posts for each row execute function public.posts_limit();

-- 4. Likes (one per user per post)
create table if not exists public.likes (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (post_id, user_id)
);
alter table public.likes enable row level security;
drop policy if exists "likes own" on public.likes;
create policy "likes own" on public.likes for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.likes_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update public.posts set likes = likes + 1 where id = new.post_id;
  else update public.posts set likes = greatest(0, likes - 1) where id = old.post_id; end if;
  return null;
end $$;
drop trigger if exists likes_count on public.likes;
create trigger likes_count after insert or delete on public.likes for each row execute function public.likes_count();

-- 5. Reports (3 reports hide a post until the owner reviews it in the Supabase dashboard)
create table if not exists public.reports (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  reason text not null default 'inappropriate' check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.reports enable row level security;
drop policy if exists "reports own" on public.reports;
create policy "reports own" on public.reports for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.reports_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.posts set reports = reports + 1, hidden = (reports + 1 >= 3) where id = new.post_id;
  return null;
end $$;
drop trigger if exists reports_count on public.reports;
create trigger reports_count after insert on public.reports for each row execute function public.reports_count();

-- 6. Blocks (you stop seeing someone's posts)
create table if not exists public.blocks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  blocked uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked)
);
alter table public.blocks enable row level security;
drop policy if exists "blocks own" on public.blocks;
create policy "blocks own" on public.blocks for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Storage bucket for community images and gift files: public to read, each user writes only in their own folder
insert into storage.buckets (id, name, public, file_size_limit)
values ('community', 'community', true, 10485760)
on conflict (id) do update set public = true, file_size_limit = 10485760;
drop policy if exists "community upload own" on storage.objects;
create policy "community upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "community delete own" on storage.objects;
create policy "community delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "community read own" on storage.objects;
create policy "community read own" on storage.objects for select to authenticated
  using (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);

-- 8. In-app account deletion (App Store rule): removes the user; posts, likes, reports, blocks, settings cascade.
create or replace function public.delete_me() returns void language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

-- 9. Table access for the app's roles (new Supabase projects do not grant these by default; without them every call is "permission denied")
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.posts to anon, authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.settings to authenticated;
grant insert, delete on public.posts to authenticated;
grant select, insert, delete on public.likes, public.reports, public.blocks to authenticated;
-- trigger helpers must not be callable from the API (Supabase security advisor)
revoke execute on function public.likes_count(), public.posts_limit(), public.reports_count() from public, anon, authenticated;

-- 10. Private recovery email (V1.5.2): only the account itself can read it; the owner sees it in the dashboard to help reset a password.
create table if not exists public.recovery (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  email text not null check (char_length(email) between 3 and 200 and email like '%_@_%._%'),
  updated_at timestamptz not null default now()
);
alter table public.recovery enable row level security;
drop policy if exists "recovery own" on public.recovery;
create policy "recovery own" on public.recovery for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.recovery to authenticated;
