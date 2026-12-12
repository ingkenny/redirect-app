-- RLS for the exit queue, cleanup and "About Last Night" tables (created in 0001), plus Storage.

-- ---------- gate_status ----------

create policy "gate_status: anyone signed in reads" on public.gate_status
  for select to authenticated using (true);
create policy "gate_status: organizer creates and deletes" on public.gate_status
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));
create policy "gate_status: staff posted at the exit updates" on public.gate_status
  for update to authenticated using (public.is_posted_at(poi_id)) with check (public.is_posted_at(poi_id));

-- ---------- cleanup ----------

create policy "cleanup_zones: crew reads" on public.cleanup_zones
  for select to authenticated using (public.is_member(event_id));
create policy "cleanup_zones: organizer writes" on public.cleanup_zones
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));
create policy "cleanup_zones: lead verifies" on public.cleanup_zones
  for update to authenticated
  using (public.my_role(event_id) = 'lead') with check (public.my_role(event_id) = 'lead');

create policy "cleanup_assignments: own, leads and organizers read" on public.cleanup_assignments
  for select to authenticated
  using (user_id = auth.uid() or public.my_role(event_id) in ('organizer', 'lead'));
create policy "cleanup_assignments: organizer assigns" on public.cleanup_assignments
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));
create policy "cleanup_assignments: volunteer updates own progress" on public.cleanup_assignments
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- A zone follows its assignments: in progress once someone starts, done when all are done
-- (unless a lead already verified it). Same rule as the mock api.
create function public.refresh_cleanup_zone_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_total int;
  v_done int;
  v_started int;
begin
  select count(*), count(*) filter (where status = 'done'), count(*) filter (where status <> 'todo')
    into v_total, v_done, v_started
  from public.cleanup_assignments where cleanup_zone_id = new.cleanup_zone_id;

  update public.cleanup_zones
  set status = case
    when v_total > 0 and v_done = v_total then 'done'
    when v_started > 0 then 'in_progress'
    else 'todo'
  end
  where id = new.cleanup_zone_id and status <> 'verified';
  return new;
end;
$$;

create trigger cleanup_assignments_refresh_zone
  after insert or update of status on public.cleanup_assignments
  for each row execute function public.refresh_cleanup_zone_status();

-- ---------- moments and recaps ----------

create policy "recaps: published for all, drafts for organizers" on public.recaps
  for select to authenticated using (status = 'published' or public.is_organizer(event_id));
create policy "recaps: organizer writes" on public.recaps
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

create policy "moments: organizers, or anyone once in a published recap" on public.moments
  for select to authenticated
  using (
    public.is_organizer(event_id)
    or exists (
      select 1 from public.recaps r
      where r.event_id = moments.event_id
        and r.status = 'published'
        and r.slides @> jsonb_build_array(jsonb_build_object('moment_id', moments.id::text))
    )
  );
create policy "moments: organizer writes" on public.moments
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

-- ---------- Storage ----------
-- Object paths start with the event id: '<event_id>/<anything>'.

insert into storage.buckets (id, name, public) values
  ('venue-maps', 'venue-maps', true),
  ('incident-photos', 'incident-photos', false),
  ('cleanup-photos', 'cleanup-photos', false),
  ('moments', 'moments', true)
on conflict (id) do nothing;

create function public.storage_event_id(p_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when (storage.foldername(p_name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then ((storage.foldername(p_name))[1])::uuid
  end;
$$;

-- Public buckets (venue-maps, moments) are readable through their public URL; only organizers upload.
create policy "storage: organizers manage venue maps and moments" on storage.objects
  for all to authenticated
  using (bucket_id in ('venue-maps', 'moments') and public.is_organizer(public.storage_event_id(name)))
  with check (bucket_id in ('venue-maps', 'moments') and public.is_organizer(public.storage_event_id(name)));

-- Private buckets: crew of the event upload and read (signed URLs).
create policy "storage: crew reads incident and cleanup photos" on storage.objects
  for select to authenticated
  using (bucket_id in ('incident-photos', 'cleanup-photos') and public.is_member(public.storage_event_id(name)));
create policy "storage: crew uploads incident and cleanup photos" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('incident-photos', 'cleanup-photos') and public.is_member(public.storage_event_id(name)));
