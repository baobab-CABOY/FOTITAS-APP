-- 2026-12-15 (Claude, owner OK): indexes for the 18 foreign keys flagged by the Supabase performance advisor.
-- Additive only. Applied to the live project as migration fotitas_v184_fk_indexes.
create index if not exists account_reports_reporter_idx on public.account_reports (reporter);
create index if not exists bans_banned_by_idx on public.bans (banned_by);
create index if not exists blocks_blocked_idx on public.blocks (blocked);
create index if not exists community_mod_votes_user_id_idx on public.community_mod_votes (user_id);
create index if not exists follows_followee_idx on public.follows (followee);
create index if not exists likes_user_id_idx on public.likes (user_id);
create index if not exists poll_votes_user_id_idx on public.poll_votes (user_id);
create index if not exists posts_user_id_idx on public.posts (user_id);
create index if not exists printer_catalog_report_id_idx on public.printer_catalog (report_id);
create index if not exists printer_profiles_user_id_idx on public.printer_profiles (user_id);
create index if not exists printer_reports_user_id_idx on public.printer_reports (user_id);
create index if not exists reports_user_id_idx on public.reports (user_id);
create index if not exists saved_profiles_target_idx on public.saved_profiles (target);
create index if not exists suggestion_reports_user_id_idx on public.suggestion_reports (user_id);
create index if not exists suggestion_votes_user_id_idx on public.suggestion_votes (user_id);
create index if not exists suggestions_user_id_idx on public.suggestions (user_id);
create index if not exists user_challenges_user_id_idx on public.user_challenges (user_id);
create index if not exists warnings_user_id_idx on public.warnings (user_id);
