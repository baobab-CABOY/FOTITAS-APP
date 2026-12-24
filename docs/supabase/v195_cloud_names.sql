-- V1.9.5, applied 2026-12-23 as fotitas_v195_cloud_names: only names made of a fixed id may be uploaded.
-- Older versions used time names and uploaded doubles; a missing file of an older picture may still be completed.
create or replace function public.cloud_name_ok(n text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(n, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
      or exists (select 1 from storage.objects o where o.bucket_id = 'cloud' and split_part(n, '/', 1) = auth.uid()::text and o.name = regexp_replace(n, '(\.src)?\.[a-z]+$', '') || '.png');
$$;
revoke all on function public.cloud_name_ok(text) from public, anon;
grant execute on function public.cloud_name_ok(text) to authenticated;
alter policy "cloud upload own" on storage.objects with check (
  bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text
  and (public.is_admin() or public.cloud_used() < 10485760) and public.cloud_name_ok(name));
-- undo: the same "alter policy" without the last condition
