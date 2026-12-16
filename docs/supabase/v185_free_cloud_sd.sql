-- V1.8.5 (2026-12-15, owner): FREE CLOUD SD. Applied to the live project as migration fotitas_v185_free_cloud_sd.
-- 10 MB per person (admins unlimited). Small pictures (WebP / JPEG, longest side 1024 px) + a small .json with the settings so
-- a cloud picture can be re-edited. The phone's Roll keeps the HD picture. HD cloud + more space = future paid plan (ROADMAP).
update storage.buckets set allowed_mime_types = array['image/png','image/jpeg','image/webp','application/json'], file_size_limit = 2097152 where id = 'cloud';
drop policy if exists "cloud upload own" on storage.objects;
create policy "cloud upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'cloud' and (storage.foldername(name))[1] = auth.uid()::text
              and (public.is_admin() or public.cloud_used() < 10485760));
