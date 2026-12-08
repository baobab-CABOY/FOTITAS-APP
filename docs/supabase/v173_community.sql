-- FOTITAS V1.7.3 (Dec 7 review): Community 2 — agreement, mods on posts, 10/day, warnings, account deletion ban,
-- public profiles, follows, saved / pinned profiles, account reports, suggestions + votes, monthly polls.
-- Additive (no data removed). Migration name: fotitas_v173_community. Project licbayemstksbuuetezs.

-- 15. Posts: which mods were used; new posts go to Art only (old gift / gathering rows stay readable); owner can put a post in their gallery
alter table public.posts add column if not exists mods text not null default '' check (char_length(mods) <= 200);
alter table public.posts add column if not exists in_gallery boolean not null default false;
drop policy if exists "posts update own gallery" on public.posts;
create policy "posts update own gallery" on public.posts for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant update (in_gallery) on public.posts to authenticated;   -- review fix: the policy needs a column grant; posts_guard pins every other column
-- only in_gallery may change through that policy: everything else is pinned by this trigger
create or replace function public.posts_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or current_setting('fotitas.internal', true) = '1' then return new; end if;
  if new.user_id <> old.user_id or new.gallery <> old.gallery or new.author <> old.author or new.caption <> old.caption or new.settings <> old.settings
     or new.image_path <> old.image_path or coalesce(new.gift_path, '') <> coalesce(old.gift_path, '') or new.likes <> old.likes or new.reports <> old.reports
     or new.hidden <> old.hidden or new.created_at <> old.created_at or new.mods <> old.mods then
    raise exception 'Only the gallery choice can be changed';
  end if;
  return new;
end $$;
drop trigger if exists posts_guard on public.posts;
create trigger posts_guard before update on public.posts for each row execute function public.posts_guard();
revoke execute on function public.posts_guard() from public, anon, authenticated;
-- the existing counters update posts.likes / reports from triggers: let them through the guard
create or replace function public.likes_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('fotitas.internal', '1', true);
  if tg_op = 'INSERT' then update public.posts set likes = likes + 1 where id = new.post_id;
  else update public.posts set likes = greatest(0, likes - 1) where id = old.post_id; end if;
  perform set_config('fotitas.internal', '0', true);
  return null;
end $$;
create or replace function public.reports_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('fotitas.internal', '1', true);
  update public.posts set reports = reports + 1, hidden = (reports + 1 >= 3) or hidden where id = new.post_id;
  perform set_config('fotitas.internal', '0', true);
  return null;
end $$;
revoke execute on function public.likes_count(), public.reports_count() from public, anon, authenticated;

-- 16. Sharing agreement (version v1): required before any post
create table if not exists public.agreements (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  version text not null check (char_length(version) <= 10),
  accepted_at timestamptz not null default now()
);
alter table public.agreements enable row level security;
drop policy if exists "agreements own" on public.agreements;
create policy "agreements own" on public.agreements for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.agreements to authenticated;
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts for insert to authenticated
  with check (auth.uid() = user_id and likes = 0 and reports = 0 and hidden = false and in_gallery = false and gallery = 'art'
              and not exists (select 1 from public.bans b where b.user_id = auth.uid())
              and exists (select 1 from public.agreements a where a.user_id = auth.uid() and a.version = 'v1'));

-- 10 posts a day (admins: no limit)
create or replace function public.posts_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.admins where user_id = new.user_id) then return new; end if;
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Daily share limit reached (10). Try again tomorrow.';
  end if;
  return new;
end $$;
drop trigger if exists posts_limit on public.posts;
create trigger posts_limit before insert on public.posts for each row execute function public.posts_limit();
revoke execute on function public.posts_limit() from public, anon, authenticated;

-- 17. Warnings: an admin deletes a post with a warning; the person sees it at sign-in
create table if not exists public.warnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  message text not null default '' check (char_length(message) <= 500),
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.warnings enable row level security;
drop policy if exists "warnings read own" on public.warnings;
create policy "warnings read own" on public.warnings for select to authenticated using (auth.uid() = user_id or public.is_admin());
drop policy if exists "warnings mark seen" on public.warnings;
create policy "warnings mark seen" on public.warnings for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id and seen = true);
grant select, update (seen) on public.warnings to authenticated;
create or replace function public.admin_delete_warn(p uuid, msg text) returns text language plpgsql security definer set search_path = public as $$
declare paths text; u uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select concat_ws(',', image_path, gift_path), user_id into paths, u from public.posts where id = p;
  if u is null then return ''; end if;
  delete from public.posts where id = p;
  if not exists (select 1 from public.admins where user_id = u) then
    insert into public.warnings (user_id, message) values (u, left(coalesce(nullif(msg, ''), 'One of your posts was removed because it broke the community rules.'), 500));
  end if;
  return paths;
end $$;
-- Ban = delete the account and everything it posted. Admins can never be removed this way. Returns the files to clean up.
create table if not exists public.banned_names (display text primary key, created_at timestamptz not null default now());
alter table public.banned_names enable row level security;
drop policy if exists "banned names read" on public.banned_names;
create policy "banned names read" on public.banned_names for select using (true);
grant select on public.banned_names to anon, authenticated;
create or replace function public.admin_ban_delete(u uuid) returns text language plpgsql security definer set search_path = public, auth, storage as $$
declare paths text; nm text;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if exists (select 1 from public.admins where user_id = u) then raise exception 'Admins cannot be banned'; end if;
  select string_agg(concat_ws(',', image_path, gift_path), ',') into paths from public.posts where user_id = u;
  select coalesce(p.display, split_part(x.email, '@', 1)) into nm from auth.users x left join public.profiles p on p.user_id = x.id where x.id = u;
  if nm is not null then insert into public.banned_names (display) values (lower(nm)) on conflict do nothing; end if;
  delete from auth.users where id = u;
  return coalesce(paths, '');
end $$;

-- 18. Public profiles
alter table public.profiles add column if not exists bio text not null default '' check (char_length(bio) <= 200);
alter table public.profiles add column if not exists city text not null default '' check (char_length(city) <= 40);
alter table public.profiles add column if not exists country text not null default '' check (char_length(country) <= 40);
alter table public.profiles add column if not exists tier text not null default 'free' check (tier in ('free', 'member', 'contributor', 'team'));
-- tier is set by admins only
create or replace function public.profiles_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tier <> coalesce(old.tier, 'free') and not public.is_admin() then new.tier := coalesce(old.tier, 'free'); end if;
  if (tg_op = 'INSERT' or new.display is distinct from old.display) and not public.is_admin()
     and exists (select 1 from public.banned_names b where b.display = lower(new.display)) then raise exception 'That username cannot be used.'; end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles for each row execute function public.profiles_guard();
revoke execute on function public.profiles_guard() from public, anon, authenticated;
create table if not exists public.follows (
  follower uuid not null default auth.uid() references auth.users on delete cascade,
  followee uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee), check (follower <> followee)
);
alter table public.follows enable row level security;
drop policy if exists "follows read" on public.follows;
create policy "follows read" on public.follows for select using (true);
drop policy if exists "follows own" on public.follows;
create policy "follows own" on public.follows for insert to authenticated with check (auth.uid() = follower);
drop policy if exists "follows delete own" on public.follows;
create policy "follows delete own" on public.follows for delete to authenticated using (auth.uid() = follower);
grant select on public.follows to anon, authenticated; grant insert, delete on public.follows to authenticated;
create table if not exists public.saved_profiles (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  target uuid not null references auth.users on delete cascade,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, target)
);
alter table public.saved_profiles enable row level security;
drop policy if exists "saved own" on public.saved_profiles;
create policy "saved own" on public.saved_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.saved_profiles to authenticated;
create or replace function public.saved_pin_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.pinned and (select count(*) from public.saved_profiles where user_id = new.user_id and pinned and target <> new.target) >= 10 then
    raise exception 'You can pin up to 10 profiles.'; end if;
  return new;
end $$;
drop trigger if exists saved_pin_limit on public.saved_profiles;
create trigger saved_pin_limit before insert or update on public.saved_profiles for each row execute function public.saved_pin_limit();
revoke execute on function public.saved_pin_limit() from public, anon, authenticated;
create table if not exists public.account_reports (
  target uuid not null references auth.users on delete cascade,
  reporter uuid not null default auth.uid() references auth.users on delete cascade,
  reason text not null default 'other' check (reason in ('spam', 'nudity', 'hate', 'impersonation', 'other')),
  created_at timestamptz not null default now(),
  primary key (target, reporter), check (target <> reporter)
);
alter table public.account_reports enable row level security;
drop policy if exists "account reports own" on public.account_reports;
create policy "account reports own" on public.account_reports for insert to authenticated with check (auth.uid() = reporter);
drop policy if exists "account reports admin" on public.account_reports;
create policy "account reports admin" on public.account_reports for select to authenticated using (public.is_admin() or auth.uid() = reporter);
grant select, insert on public.account_reports to authenticated;
-- 19. Suggestions + monthly vote
create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author text not null check (char_length(author) between 1 and 32),
  category text not null check (category in ('mods', 'bugs', 'printers', 'improvements', 'misc', 'community')),
  title text not null check (char_length(title) between 3 and 80),
  body text not null default '' check (char_length(body) <= 500),
  votes integer not null default 0, reports integer not null default 0, hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.suggestions enable row level security;
drop policy if exists "suggestions read" on public.suggestions;
create policy "suggestions read" on public.suggestions for select using (not hidden or auth.uid() = user_id or public.is_admin());
drop policy if exists "suggestions insert" on public.suggestions;
create policy "suggestions insert" on public.suggestions for insert to authenticated with check (auth.uid() = user_id and votes = 0 and reports = 0 and hidden = false
  and not exists (select 1 from public.bans b where b.user_id = auth.uid()));
drop policy if exists "suggestions delete own" on public.suggestions;
create policy "suggestions delete own" on public.suggestions for delete to authenticated using (auth.uid() = user_id or public.is_admin());
grant select on public.suggestions to anon, authenticated; grant insert, delete on public.suggestions to authenticated;
create or replace function public.suggestions_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.suggestions where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can post 5 suggestions a day.'; end if;
  return new;
end $$;
drop trigger if exists suggestions_limit on public.suggestions;
create trigger suggestions_limit before insert on public.suggestions for each row execute function public.suggestions_limit();
create table if not exists public.suggestion_votes (
  suggestion_id uuid not null references public.suggestions on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (suggestion_id, user_id)
);
alter table public.suggestion_votes enable row level security;
drop policy if exists "svotes own" on public.suggestion_votes;
create policy "svotes own" on public.suggestion_votes for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, delete on public.suggestion_votes to authenticated;
create table if not exists public.suggestion_reports (
  suggestion_id uuid not null references public.suggestions on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  reason text not null default 'other' check (reason in ('spam', 'nudity', 'hate', 'other')),
  primary key (suggestion_id, user_id)
);
alter table public.suggestion_reports enable row level security;
drop policy if exists "sreports own" on public.suggestion_reports;
create policy "sreports own" on public.suggestion_reports for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "sreports admin" on public.suggestion_reports;
create policy "sreports admin" on public.suggestion_reports for select to authenticated using (public.is_admin() or auth.uid() = user_id);
grant select, insert on public.suggestion_reports to authenticated;
create or replace function public.suggestion_counts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'suggestion_votes' then
    if tg_op = 'INSERT' then update public.suggestions set votes = votes + 1 where id = new.suggestion_id;
    else update public.suggestions set votes = greatest(0, votes - 1) where id = old.suggestion_id; end if;
  else update public.suggestions set reports = reports + 1, hidden = hidden or reports + 1 >= 3 where id = new.suggestion_id; end if;
  return null;
end $$;
drop trigger if exists svotes_count on public.suggestion_votes;
create trigger svotes_count after insert or delete on public.suggestion_votes for each row execute function public.suggestion_counts();
drop trigger if exists sreports_count on public.suggestion_reports;
create trigger sreports_count after insert on public.suggestion_reports for each row execute function public.suggestion_counts();
revoke execute on function public.suggestion_counts(), public.suggestions_limit() from public, anon, authenticated;

-- one call for a public profile card
create or replace function public.profile_stats(u uuid) returns table (display text, bio text, city text, country text, tier text, joined timestamptz,
  shared bigint, votes bigint, followers bigint, following bigint) language sql stable security definer set search_path = public as $$
  select p.display, p.bio, p.city, p.country, p.tier, p.created_at,
    (select count(*) from public.posts x where x.user_id = u and not x.hidden),
    (select count(*) from public.suggestion_votes v where v.user_id = u),
    (select count(*) from public.follows f where f.followee = u),
    (select count(*) from public.follows f where f.follower = u)
  from public.profiles p where p.user_id = u;
$$;


-- 20. Monthly poll (admins create, one per month; everyone votes once; results through poll_results)
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  month text not null unique check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  question text not null check (char_length(question) between 3 and 200),
  options text[] not null check (array_length(options, 1) between 2 and 6),
  created_at timestamptz not null default now()
);
alter table public.polls enable row level security;
drop policy if exists "polls read" on public.polls;
create policy "polls read" on public.polls for select using (true);
drop policy if exists "polls admin" on public.polls;
create policy "polls admin" on public.polls for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.polls to anon, authenticated; grant insert, update, delete on public.polls to authenticated;
create table if not exists public.poll_votes (
  poll_id uuid not null references public.polls on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  choice smallint not null check (choice between 0 and 5),
  primary key (poll_id, user_id)
);
alter table public.poll_votes enable row level security;
drop policy if exists "poll votes own" on public.poll_votes;
create policy "poll votes own" on public.poll_votes for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.polls p where p.id = poll_id and choice < array_length(p.options, 1)));
grant select, insert, update on public.poll_votes to authenticated;
create or replace function public.poll_results(p uuid) returns table (choice smallint, n bigint) language sql stable security definer set search_path = public as $$
  select choice, count(*) from public.poll_votes where poll_id = p group by choice;
$$;

-- admin account list: + warnings and account reports
drop function if exists public.admin_accounts();
create function public.admin_accounts() returns table (
  user_id uuid, display text, created_at timestamptz, last_sign_in_at timestamptz, posts bigint, posts_24h bigint, posts_7d bigint, posts_30d bigint,
  cloud_bytes bigint, banned boolean, is_admin boolean, warnings bigint, account_reports bigint, post_reports bigint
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
    exists (select 1 from public.admins a where a.user_id = u.id),
    (select count(*) from public.warnings w where w.user_id = u.id),
    (select count(*) from public.account_reports r where r.target = u.id),
    (select coalesce(sum(x.reports), 0)::bigint from public.posts x where x.user_id = u.id)
  from auth.users u left join public.profiles p on p.user_id = u.id;
end $$;
revoke all on function public.admin_accounts(), public.admin_delete_warn(uuid, text), public.admin_ban_delete(uuid) from public, anon;
grant execute on function public.admin_accounts(), public.admin_delete_warn(uuid, text), public.admin_ban_delete(uuid) to authenticated;
grant execute on function public.profile_stats(uuid), public.poll_results(uuid) to anon, authenticated;
