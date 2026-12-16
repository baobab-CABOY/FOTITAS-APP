-- V1.9.0 (2026-12-15, owner): Free Cloud = 30 MB per person (was 10 MB). Admins unlimited.
-- NOT YET APPLIED to the live project: the agent's apply was blocked by auto mode; apply it after the owner approves
-- (Supabase connector apply_migration, name fotitas_v190_cloud_30mb, or the SQL editor). Until then the server still stops at 10 MB.
drop policy if exists "cloud upload own" on storage.objects;
create policy "cloud upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text
              and (public.is_admin() or public.cloud_used() < 31457280));
