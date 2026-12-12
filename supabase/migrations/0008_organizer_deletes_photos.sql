-- Organizers can delete incident and cleanup photos of their event (wrong uploads, tests).
create policy "storage: organizers delete incident and cleanup photos" on storage.objects
  for delete to authenticated
  using (bucket_id in ('incident-photos', 'cleanup-photos') and public.is_organizer(public.storage_event_id(name)));
