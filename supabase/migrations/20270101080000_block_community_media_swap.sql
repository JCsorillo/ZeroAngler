-- A photo name already used by a post cannot be uploaded again, so a reviewed
-- image cannot be deleted and replaced with an unreviewed one.
alter policy "Community authors upload into their own folder" on storage.objects
with check (
  bucket_id = 'community-media'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and not exists (select 1 from public.community_posts p where p.image_path = storage.objects.name)
);
