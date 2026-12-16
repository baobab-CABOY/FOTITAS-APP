-- V1.8.2 Community mods (.fotitas files): share, download count, votes. Run once in Supabase → SQL editor.
-- 2026-12-15 fix: the vote check compared m.id with m.mod_id (uuid = text error); now community_mod_votes.mod_id. Applied to the live project as migration fotitas_v182_community_mods.
create table if not exists public.community_mods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author text not null check (char_length(author) between 1 and 32),
  mod_id text not null check (mod_id ~ '^[a-z0-9-]{1,40}$'),
  name text not null check (char_length(name) between 1 and 40),
  icon text not null default '🧩' check (char_length(icon) <= 8),
  descr text not null default '' check (char_length(descr) <= 200),
  body text not null check (char_length(body) <= 65536 and body like '%"fotitas_mod"%'),
  downloads integer not null default 0, votes integer not null default 0, reports integer not null default 0, hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, mod_id)
);
alter table public.community_mods enable row level security;
drop policy if exists "cmods read" on public.community_mods;
create policy "cmods read" on public.community_mods for select using (not hidden or auth.uid() = user_id or public.is_admin());
drop policy if exists "cmods insert" on public.community_mods;
create policy "cmods insert" on public.community_mods for insert to authenticated with check (auth.uid() = user_id and downloads = 0 and votes = 0 and reports = 0 and hidden = false);
drop policy if exists "cmods delete" on public.community_mods;
create policy "cmods delete" on public.community_mods for delete to authenticated using (auth.uid() = user_id or public.is_admin());
drop policy if exists "cmods admin hide" on public.community_mods;
create policy "cmods admin hide" on public.community_mods for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.community_mods to anon, authenticated; grant insert, delete, update on public.community_mods to authenticated;

create or replace function public.cmods_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.community_mods where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can share 5 mods a day.'; end if;
  return new;
end $$;
drop trigger if exists cmods_limit on public.community_mods;
create trigger cmods_limit before insert on public.community_mods for each row execute function public.cmods_limit();

create table if not exists public.community_mod_votes (
  mod_id uuid not null references public.community_mods on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (mod_id, user_id)
);
alter table public.community_mod_votes enable row level security;
drop policy if exists "cmvotes own" on public.community_mod_votes;
create policy "cmvotes own" on public.community_mod_votes for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, delete on public.community_mod_votes to authenticated;

create or replace function public.cmods_votes() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update public.community_mods set votes = votes + 1 where id = new.mod_id;
  else update public.community_mods set votes = greatest(0, votes - 1) where id = old.mod_id; end if;
  return null;
end $$;
drop trigger if exists cmvotes_count on public.community_mod_votes;
create trigger cmvotes_count after insert or delete on public.community_mod_votes for each row execute function public.cmods_votes();

-- download counter: anyone may add 1, nothing else
create or replace function public.community_mod_download(m uuid) returns void language sql security definer set search_path = public as $$
  update public.community_mods set downloads = downloads + 1 where id = m and not hidden;
$$;
revoke execute on function public.cmods_limit(), public.cmods_votes() from public, anon, authenticated;
grant execute on function public.community_mod_download(uuid) to anon, authenticated;

-- review fixes: share again = update your own row (counters stay), no votes on hidden mods, name / text must match the file
drop policy if exists "cmods update own" on public.community_mods;
create policy "cmods update own" on public.community_mods for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create or replace function public.cmods_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and not public.is_admin() then
    new.downloads := old.downloads; new.votes := old.votes; new.reports := old.reports; new.hidden := old.hidden; new.user_id := old.user_id; new.created_at := old.created_at;
  end if;
  begin
    if (new.body::jsonb ->> 'fotitas_mod') is distinct from '1' or (new.body::jsonb ->> 'id') is distinct from new.mod_id or (new.body::jsonb ->> 'name') is distinct from new.name then
      raise exception 'The listing must match the mod file (id and name).'; end if;
  exception when invalid_text_representation then raise exception 'Not a valid mod file.'; end;
  return new;
end $$;
drop trigger if exists cmods_guard on public.community_mods;
create trigger cmods_guard before insert or update on public.community_mods for each row execute function public.cmods_guard();
revoke execute on function public.cmods_guard() from public, anon, authenticated;
drop policy if exists "cmvotes own" on public.community_mod_votes;
create policy "cmvotes own" on public.community_mod_votes for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.community_mods m where m.id = community_mod_votes.mod_id and not m.hidden));
-- note: download counts are a rough popularity signal (anyone can add 1); votes need an account.
