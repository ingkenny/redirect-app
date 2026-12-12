-- RLS lets any crew member of the event update an activation (to report the queue),
-- but can't limit WHICH columns change. This trigger does: crew may change `queue_level` only,
-- organizers may change anything. No signed-in user (service role, SQL editor, seed) means no limit.
create function public.guard_activation_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or public.is_organizer(old.event_id) then
    return new;
  end if;
  if (to_jsonb(new) - 'queue_level') is distinct from (to_jsonb(old) - 'queue_level') then
    raise exception 'Crew can only update the queue level.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger activations_guard_update before update on public.activations
  for each row execute function public.guard_activation_update();
