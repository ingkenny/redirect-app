-- Shuttle buses between the festival and nearby towns (api.transport).
-- Anyone signed in reads; organizers write. Departures are live (Realtime) for delays.

create table public.shuttle_lines (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  color text not null default '#1EC8FF',
  stops jsonb not null default '[]'::jsonb
);
create index shuttle_lines_event_idx on public.shuttle_lines (event_id);

-- event_id is copied from the line (trigger) for RLS and realtime filters.
create table public.shuttle_departures (
  id uuid primary key default gen_random_uuid(),
  line_id uuid not null references public.shuttle_lines (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  stop_name text not null,
  scheduled_at timestamptz not null,
  delay_min integer not null default 0 check (delay_min between 0 and 180),
  status text not null default 'on_time' check (status in ('on_time', 'delayed', 'cancelled'))
);
create index shuttle_departures_event_idx on public.shuttle_departures (event_id, scheduled_at);

create function public.set_event_id_from_shuttle_line() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.event_id := (select l.event_id from public.shuttle_lines l where l.id = new.line_id);
  return new;
end;
$$;
create trigger shuttle_departures_event_id
  before insert or update of line_id on public.shuttle_departures
  for each row execute function public.set_event_id_from_shuttle_line();

alter table public.shuttle_lines enable row level security;
alter table public.shuttle_departures enable row level security;
grant select, insert, update, delete on public.shuttle_lines, public.shuttle_departures to authenticated;

create policy "shuttle_lines: anyone signed in reads" on public.shuttle_lines
  for select to authenticated using (true);
create policy "shuttle_lines: organizer writes" on public.shuttle_lines
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

create policy "shuttle_departures: anyone signed in reads" on public.shuttle_departures
  for select to authenticated using (true);
create policy "shuttle_departures: organizer writes" on public.shuttle_departures
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

alter publication supabase_realtime add table public.shuttle_departures;
