-- RLS lets volunteers update their own cleanup assignment and leads update cleanup zones,
-- but can't limit WHICH columns change. These triggers do (same idea as 0007):
--   * cleanup_assignments: the volunteer may change the checklist, photos, status (not 'verified')
--     and done_at; 'done' needs every checklist item checked and an "after" photo;
--   * cleanup_zones: a lead may only mark a zone verified (by themselves).
-- Organizers, no signed-in user (service role, seed) and updates made by other triggers
-- (refresh_cleanup_zone_status) are not limited.

create function public.guard_cleanup_assignment_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or pg_trigger_depth() > 1 or public.is_organizer(old.event_id) then
    return new;
  end if;
  if (to_jsonb(new) - 'checklist_state' - 'before_photo_path' - 'after_photo_path' - 'status' - 'done_at') is distinct from
     (to_jsonb(old) - 'checklist_state' - 'before_photo_path' - 'after_photo_path' - 'status' - 'done_at') then
    raise exception 'You can only update your checklist, photos and status.' using errcode = '42501';
  end if;
  if new.status = 'verified' and old.status is distinct from 'verified' then
    raise exception 'Only a lead can verify a zone.' using errcode = '42501';
  end if;
  if new.status = 'done' and old.status is distinct from 'done' then
    if new.after_photo_path is null then
      raise exception 'Add an "after" photo first.' using errcode = '23514';
    end if;
    if exists (
      select 1
      from public.cleanup_zones z, jsonb_array_elements(z.checklist) item
      where z.id = new.cleanup_zone_id
        and not coalesce((new.checklist_state ->> (item ->> 'id'))::boolean, false)
    ) then
      raise exception 'Finish the checklist first.' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger cleanup_assignments_guard_update before update on public.cleanup_assignments
  for each row execute function public.guard_cleanup_assignment_update();

create function public.guard_cleanup_zone_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or pg_trigger_depth() > 1 or public.is_organizer(old.event_id) then
    return new;
  end if;
  if (to_jsonb(new) - 'status' - 'verified_by') is distinct from (to_jsonb(old) - 'status' - 'verified_by')
     or new.status <> 'verified' or new.verified_by is distinct from auth.uid() then
    raise exception 'Leads can only verify a zone.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger cleanup_zones_guard_update before update on public.cleanup_zones
  for each row execute function public.guard_cleanup_zone_update();
