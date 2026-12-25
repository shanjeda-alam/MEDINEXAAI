create policy "injury_photos_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'injury-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "injury_photos_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'injury-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "injury_photos_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'injury-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);