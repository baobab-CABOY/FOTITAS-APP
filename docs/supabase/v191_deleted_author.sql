-- V1.9.1 (2026-12-17) owner decision: posts kept after someone deletes their own account show
-- "deleted account" instead of the username (privacy: a username is personal information).
-- Applied to the live project as migration fotitas_v191_deleted_author. Safe to run twice.
create or replace function public.delete_me() returns void language plpgsql security definer set search_path = public as $$
begin
  update public.posts set author = 'deleted account' where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
-- Posts already orphaned before this change (there were 0 on 2026-12-17):
update public.posts set author = 'deleted account' where user_id is null and author <> 'deleted account';
