-- V1.9.5, applied 2026-12-23 as fotitas_v195_cloud_cleanup: doubles of ONE account go to a private trash. docs/LIBRARY-REBUILD.md §8.
-- No policy and no grant: only the server itself reads these.
insert into storage.buckets (id, name, public) values ('cloud_trash', 'cloud_trash', false) on conflict (id) do nothing;
create table if not exists public.cloud_cleanup (
  name text primary key, etag text not null, bytes bigint, kept_stem text not null,
  status text not null default 'listed' check (status in ('listed', 'approved', 'moved', 'error')), note text, listed_at timestamptz not null default now(), moved_at timestamptz);
create table if not exists public.cloud_first_seen (user_id uuid not null, stem text not null, first_seen timestamptz not null, primary key (user_id, stem));
create table if not exists public.cloud_cleanup_key (id boolean primary key default true check (id), token text not null default encode(extensions.gen_random_bytes(32), 'hex'));
insert into public.cloud_cleanup_key default values on conflict do nothing;
alter table public.cloud_cleanup enable row level security;
alter table public.cloud_first_seen enable row level security;
alter table public.cloud_cleanup_key enable row level security;
revoke all on public.cloud_cleanup, public.cloud_first_seen, public.cloud_cleanup_key from anon, authenticated;
-- run 2026-12-23, after the move: drop table public.cloud_cleanup_key; revoke all on public.cloud_cleanup from service_role; drop extension pg_net;
