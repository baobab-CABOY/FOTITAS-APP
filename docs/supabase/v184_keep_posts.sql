-- V1.8.4 (2026-12-14) owner decision: when someone deletes THEIR OWN account, their Community posts stay
-- (picture, caption and the author name saved in the post). Posts removed by an admin (admin_delete_post) or
-- hidden by a ban are unchanged. Run once in Supabase → SQL editor, after v183. Safe to run twice.

-- 1. Every foreign key from posts.user_id to auth.users is replaced by one that sets user_id to NULL
--    (looked up by column, so it works whatever the constraint is called).
alter table public.posts alter column user_id drop not null;
do $$
declare c record;
begin
  for c in
    select con.conname from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attnum = any(con.conkey)
    where con.conrelid = 'public.posts'::regclass and con.contype = 'f' and a.attname = 'user_id'
  loop
    execute format('alter table public.posts drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.posts add constraint posts_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;

-- 2. Checks (run them and look at the result):
--    a) exactly one FK on posts.user_id, with "on delete set null" (confdeltype = 'n'):
select conname, confdeltype from pg_constraint where conrelid = 'public.posts'::regclass and contype = 'f';
--    b) storage: older projects had storage.objects.owner → auth.users. If this lists such a key,
--       deleting an account that still owns kept post images would FAIL. Tell Claude before using "Delete my account".
select conname from pg_constraint where conrelid = 'storage.objects'::regclass and contype = 'f';
--    c) posts of deleted accounts (after someone deletes their account):
-- select count(*) from public.posts where user_id is null;

-- The app (V1.8.4) keeps the post images in storage (community/<user>/...) when an account deletes itself;
-- every other file of that account is removed. Orphan posts (user_id null) stay readable (policy "posts read"),
-- and only an admin can remove them (admin_delete_post).
