-- How crowded each zone is right now (api.map.listZoneCrowd / updateZoneCrowd / subscribeToZoneCrowd).
-- One row per zone. Anyone signed in reads (fans see it on the map); organizers and leads set it.

create table public.zone_crowd (
  zone_id uuid primary key references public.zones (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  level text not null default 'low' check (level in ('low', 'medium', 'high')),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index zone_crowd_event_idx on public.zone_crowd (event_id);

-- event_id comes from the zone; updated_at / updated_by from the database.
create function public.set_zone_crowd_defaults() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.event_id := (select z.event_id from public.zones z where z.id = new.zone_id);
  -- The seed (no signed-in user) keeps its own "minutes ago" times.
  if tg_op = 'UPDATE' or auth.uid() is not null then
    new.updated_at := now();
  end if;
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;
create trigger zone_crowd_defaults
  before insert or update on public.zone_crowd
  for each row execute function public.set_zone_crowd_defaults();

alter table public.zone_crowd enable row level security;
grant select, insert, update, delete on public.zone_crowd to authenticated;

create policy "zone_crowd: anyone signed in reads" on public.zone_crowd
  for select to authenticated using (true);
create policy "zone_crowd: organizer or lead inserts" on public.zone_crowd
  for insert to authenticated with check (public.my_role(event_id) in ('organizer', 'lead'));
create policy "zone_crowd: organizer or lead updates" on public.zone_crowd
  for update to authenticated
  using (public.my_role(event_id) in ('organizer', 'lead'))
  with check (public.my_role(event_id) in ('organizer', 'lead'));
create policy "zone_crowd: organizer deletes" on public.zone_crowd
  for delete to authenticated using (public.is_organizer(event_id));

alter publication supabase_realtime add table public.zone_crowd;
