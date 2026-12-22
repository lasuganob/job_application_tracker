-- Profile photos (PROFILE_PHOTO_PLAN.md, decisions P1-P5).
-- A user has at most one photo, stored in the private `avatars` bucket under their own folder and
-- referenced by profiles.avatar_path. The legacy profiles.avatar_url column is left in place and is
-- not read by the app (P1).
--
-- No data change: adds a nullable column, a bucket, and Storage policies only.
-- No new table grants: authenticated already has SELECT, UPDATE on profiles, and the existing
-- profiles_update_own policy limits updates to the user's own row.

alter table public.profiles
  add column avatar_path text unique
    check (avatar_path is null or avatar_path like id::text || '/%');

-- ---------------------------------------------------------------------------
-- Storage (P2): private bucket, one folder per user, PNG/JPEG/WebP up to 2 MB, files never
-- overwritten (no UPDATE policy).
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

create policy avatars_objects_select_own
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_objects_insert_own
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_objects_delete_own
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
