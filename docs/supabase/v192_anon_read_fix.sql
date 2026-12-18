-- V1.9.2 server fix (2026-12-18, Claude, owner asked "check all Supabase, make sure everything is ok").
-- Bug: three read policies applied to every role and called is_admin(), which the anon role may not execute.
-- Signed-out reads of printer_catalog (seen as HTTP 401 in the API logs), suggestions and community_mods failed.
-- Fix: signed-out users get a policy without is_admin(); signed-in users keep the old rule. Same visible rows.
-- Applied to the live project as migration fotitas_v192_anon_read_fix on 2026-12-18 (owner OK). Safe to run twice.
drop policy if exists "pp read approved" on public.printer_catalog;
drop policy if exists "pp read anon" on public.printer_catalog;
drop policy if exists "pp read signed in" on public.printer_catalog;
create policy "pp read anon" on public.printer_catalog for select to anon using (approved);
create policy "pp read signed in" on public.printer_catalog for select to authenticated using (approved or public.is_admin());

drop policy if exists "suggestions read" on public.suggestions;
drop policy if exists "suggestions read anon" on public.suggestions;
drop policy if exists "suggestions read signed in" on public.suggestions;
create policy "suggestions read anon" on public.suggestions for select to anon using (not hidden);
create policy "suggestions read signed in" on public.suggestions for select to authenticated using ((not hidden) or (select auth.uid()) = user_id or public.is_admin());

drop policy if exists "cmods read" on public.community_mods;
drop policy if exists "cmods read anon" on public.community_mods;
drop policy if exists "cmods read signed in" on public.community_mods;
create policy "cmods read anon" on public.community_mods for select to anon using (not hidden);
create policy "cmods read signed in" on public.community_mods for select to authenticated using ((not hidden) or (select auth.uid()) = user_id or public.is_admin());
