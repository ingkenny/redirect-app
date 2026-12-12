-- Row Level Security for the core tables. Exit / cleanup / recap tables are in 0005.
-- Rules (from the team plan):
--   * public data (event, line-up, activations, zones, public pois, public info, public alerts):
--     any signed-in user, anonymous festival-goers included;
--   * crew data: members of the event only; volunteers see their team's tasks and the incidents they reported;
--   * leads manage their team; organizers manage everything; invite codes: organizers only.
-- Helper functions are SECURITY DEFINER so policies on event_members don't recurse.

-- ---------- Grants (RLS decides the rows) ----------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.events to anon;

-- ---------- Helpers ----------

create function public.is_member(p_event_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_members m where m.event_id = p_event_id and m.user_id = auth.uid()
  );
$$;

create function public.my_role(p_event_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.role from public.event_members m where m.event_id = p_event_id and m.user_id = auth.uid();
$$;

create function public.my_team(p_event_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.team_id from public.event_members m where m.event_id = p_event_id and m.user_id = auth.uid();
$$;

create function public.is_organizer(p_event_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role(p_event_id) = 'organizer', false);
$$;

create function public.is_lead_of(p_team_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.teams t
    join public.event_members m on m.event_id = t.event_id
    where t.id = p_team_id and m.user_id = auth.uid() and m.role = 'lead' and m.team_id = p_team_id
  );
$$;

-- Organizer of the event, or lead of that team.
create function public.can_manage_team(p_event_id uuid, p_team_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_organizer(p_event_id) or (p_team_id is not null and public.is_lead_of(p_team_id));
$$;

-- The signed-in user and this profile are crew in at least one common event.
create function public.shares_event_with(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.event_members me
    join public.event_members other on other.event_id = me.event_id
    where me.user_id = auth.uid() and other.user_id = p_user_id
  );
$$;

-- The signed-in user has a shift at this post (poi) right now.
create function public.is_posted_at(p_poi_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.shifts s
    join public.shift_assignments a on a.shift_id = s.id
    where s.post_poi_id = p_poi_id and a.user_id = auth.uid() and now() >= s.starts_at and now() < s.ends_at
  );
$$;

-- Zone of the signed-in user's current post, for zone-targeted alerts.
create function public.my_current_zone(p_event_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.zone_id
  from public.shifts s
  join public.shift_assignments a on a.shift_id = s.id
  join public.pois p on p.id = s.post_poi_id
  where s.event_id = p_event_id and a.user_id = auth.uid() and now() >= s.starts_at and now() < s.ends_at
  limit 1;
$$;

-- Same rules as matchesAudience() in packages/shared/src/utils/audience.ts.
create function public.alert_visible(p_event_id uuid, p_audience jsonb) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_role text := public.my_role(p_event_id);
begin
  if coalesce((p_audience ->> 'is_public')::boolean, false) then
    return true;
  end if;
  if v_role is null then
    return false;
  end if;
  if v_role = 'organizer' then
    return true;
  end if;
  if jsonb_array_length(coalesce(p_audience -> 'roles', '[]')) > 0
     and not (p_audience -> 'roles') ? v_role then
    return false;
  end if;
  if jsonb_array_length(coalesce(p_audience -> 'team_ids', '[]')) > 0
     and not coalesce((p_audience -> 'team_ids') ? (public.my_team(p_event_id)::text), false) then
    return false;
  end if;
  if jsonb_array_length(coalesce(p_audience -> 'zone_ids', '[]')) > 0
     and not coalesce((p_audience -> 'zone_ids') ? (public.my_current_zone(p_event_id)::text), false) then
    return false;
  end if;
  return true;
end;
$$;

-- ---------- Enable RLS on every table ----------

alter table public.events enable row level security;
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.event_members enable row level security;
alter table public.invite_codes enable row level security;
alter table public.zones enable row level security;
alter table public.pois enable row level security;
alter table public.gate_status enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_assignments enable row level security;
alter table public.tasks enable row level security;
alter table public.incidents enable row level security;
alter table public.alerts enable row level security;
alter table public.cleanup_zones enable row level security;
alter table public.cleanup_assignments enable row level security;
alter table public.artists enable row level security;
alter table public.performances enable row level security;
alter table public.activations enable row level security;
alter table public.favorites enable row level security;
alter table public.moments enable row level security;
alter table public.recaps enable row level security;
alter table public.info_pages enable row level security;
alter table public.contacts enable row level security;

-- ---------- events ----------

create policy "events: anyone reads" on public.events
  for select to anon, authenticated using (true);
create policy "events: organizer updates" on public.events
  for update to authenticated using (public.is_organizer(id)) with check (public.is_organizer(id));

-- ---------- profiles ----------

create policy "profiles: self and fellow crew read" on public.profiles
  for select to authenticated using (id = auth.uid() or public.shares_event_with(id));
create policy "profiles: self inserts" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles: self updates" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ---------- teams ----------

create policy "teams: crew reads" on public.teams
  for select to authenticated using (public.is_member(event_id));
create policy "teams: organizer writes" on public.teams
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

-- ---------- event_members ----------

create policy "event_members: crew reads" on public.event_members
  for select to authenticated using (public.is_member(event_id));
create policy "event_members: organizer writes" on public.event_members
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

-- ---------- invite_codes (join-event uses the service role) ----------

create policy "invite_codes: organizer only" on public.invite_codes
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

-- ---------- zones and pois ----------

create policy "zones: anyone signed in reads" on public.zones
  for select to authenticated using (true);
create policy "zones: organizer writes" on public.zones
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

create policy "pois: public ones for all, posts for crew" on public.pois
  for select to authenticated using (is_public or public.is_member(event_id));
create policy "pois: organizer writes" on public.pois
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

-- ---------- shifts and assignments ----------

create policy "shifts: crew reads" on public.shifts
  for select to authenticated using (public.is_member(event_id));
create policy "shifts: organizer or team lead writes" on public.shifts
  for all to authenticated
  using (public.can_manage_team(event_id, team_id)) with check (public.can_manage_team(event_id, team_id));

create policy "shift_assignments: crew reads" on public.shift_assignments
  for select to authenticated using (public.is_member(event_id));
create policy "shift_assignments: organizer or lead assigns" on public.shift_assignments
  for insert to authenticated
  with check (public.can_manage_team(event_id, (select s.team_id from public.shifts s where s.id = shift_id)));
create policy "shift_assignments: organizer or lead removes" on public.shift_assignments
  for delete to authenticated
  using (public.can_manage_team(event_id, (select s.team_id from public.shifts s where s.id = shift_id)));
create policy "shift_assignments: self checks in, lead or organizer edits" on public.shift_assignments
  for update to authenticated
  using (
    user_id = auth.uid()
    or public.can_manage_team(event_id, (select s.team_id from public.shifts s where s.id = shift_id))
  )
  with check (
    user_id = auth.uid()
    or public.can_manage_team(event_id, (select s.team_id from public.shifts s where s.id = shift_id))
  );

-- ---------- tasks ----------

create policy "tasks: organizer, own team or assignee reads" on public.tasks
  for select to authenticated
  using (
    public.is_organizer(event_id)
    or assignee_id = auth.uid()
    or (team_id is not null and team_id = public.my_team(event_id))
  );
create policy "tasks: organizer or lead creates" on public.tasks
  for insert to authenticated with check (public.can_manage_team(event_id, team_id));
create policy "tasks: organizer or lead deletes" on public.tasks
  for delete to authenticated using (public.can_manage_team(event_id, team_id));
create policy "tasks: assignee, lead or organizer updates" on public.tasks
  for update to authenticated
  using (assignee_id = auth.uid() or public.can_manage_team(event_id, team_id))
  with check (assignee_id = auth.uid() or public.can_manage_team(event_id, team_id));

-- ---------- incidents ----------

create policy "incidents: organizer, reporter or lead of the team reads" on public.incidents
  for select to authenticated
  using (
    public.is_organizer(event_id)
    or reporter_id = auth.uid()
    or (
      public.my_role(event_id) = 'lead'
      and (
        assigned_team_id = public.my_team(event_id)
        or exists (
          select 1 from public.event_members m
          where m.event_id = incidents.event_id and m.user_id = incidents.reporter_id
            and m.team_id = public.my_team(incidents.event_id)
        )
      )
    )
  );
create policy "incidents: crew reports as themselves" on public.incidents
  for insert to authenticated with check (public.is_member(event_id) and reporter_id = auth.uid());
create policy "incidents: lead or organizer updates" on public.incidents
  for update to authenticated
  using (public.my_role(event_id) in ('organizer', 'lead'))
  with check (public.my_role(event_id) in ('organizer', 'lead'));

-- ---------- alerts ----------

create policy "alerts: audience reads" on public.alerts
  for select to authenticated using (public.alert_visible(event_id, audience));
create policy "alerts: organizer, or lead to own team only" on public.alerts
  for insert to authenticated
  with check (
    public.is_organizer(event_id)
    or (
      public.my_role(event_id) = 'lead'
      and not coalesce((audience ->> 'is_public')::boolean, false)
      and audience -> 'team_ids' = jsonb_build_array(public.my_team(event_id)::text)
    )
  );

-- ---------- line-up, activations, favorites ----------

create policy "artists: anyone signed in reads" on public.artists
  for select to authenticated using (true);
create policy "artists: organizer writes" on public.artists
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

create policy "performances: anyone signed in reads" on public.performances
  for select to authenticated using (true);
create policy "performances: organizer writes" on public.performances
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

create policy "activations: anyone signed in reads" on public.activations
  for select to authenticated using (true);
create policy "activations: organizer writes" on public.activations
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));
create policy "activations: crew updates the queue" on public.activations
  for update to authenticated using (public.is_member(event_id)) with check (public.is_member(event_id));

create policy "favorites: own only" on public.favorites
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- info ----------

create policy "info_pages: public for all, crew pages for crew" on public.info_pages
  for select to authenticated using (audience = 'public' or public.is_member(event_id));
create policy "info_pages: organizer writes" on public.info_pages
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));

create policy "contacts: public for all, crew contacts for crew" on public.contacts
  for select to authenticated using (audience = 'public' or public.is_member(event_id));
create policy "contacts: organizer writes" on public.contacts
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));
