-- V1.8.4 (2026-12-14) owner decision: when someone deletes THEIR OWN account, their Community posts stay
-- (picture, caption and the author name saved in the post). Posts removed by an admin (admin_delete_post) or
-- hidden by a ban are unchanged. Run once in Supabase → SQL editor, after v183. Safe to run twice.
alter table public.posts alter column user_id drop not null;
alter table public.posts drop constraint if exists posts_user_id_fkey;
alter table public.posts add constraint posts_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
-- The app (V1.8.4) now keeps the post images in storage (community/<user>/...) when an account deletes itself;
-- every other file of that account is removed. Check after running:
--   select count(*) from public.posts where user_id is null;   -- posts of deleted accounts
