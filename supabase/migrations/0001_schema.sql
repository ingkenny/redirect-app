-- Redirect: every table of the app (23). Column names match packages/shared/src/types/domain.ts.
-- Enums are text + check constraints with the same values as packages/shared/src/types/enums.ts.
-- Every row belongs to one event; RLS (0002, 0005) filters by the user's role in event_members.

-- ---------- Event and people ----------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue_map_path text,
  timezone text not null default 'Europe/Bucharest',
  phase text not null default 'live' check (phase in ('live', 'exit', 'cleanup', 'ended')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Guest',
  phone text,
  push_token text,
  created_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  color text not null default '#6A2BD9',
  lead_id uuid references public.profiles (id) on delete set null
);
create index teams_event_idx on public.teams (event_id);

create table public.event_members (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('organizer', 'lead', 'staff', 'volunteer')),
  team_id uuid references public.teams (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_members_user_idx on public.event_members (user_id);
create index event_members_team_idx on public.event_members (team_id);

create table public.invite_codes (
  code text primary key,
  event_id uuid not null references public.events (id) on delete cascade,
  role text not null check (role in ('organizer', 'lead', 'staff', 'volunteer')),
  team_id uuid references public.teams (id) on delete set null,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0
);
create index invite_codes_event_idx on public.invite_codes (event_id);

-- ---------- Map ----------

create table public.zones (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  kind text not null default 'general'
    check (kind in ('stage', 'food', 'activation', 'camping', 'backstage', 'entrance', 'beach', 'general')),
  polygon jsonb not null default '[]'::jsonb,
  color text not null default '#6A2BD9',
  area_weight numeric not null default 1 check (area_weight > 0)
);
create index zones_event_idx on public.zones (event_id);

create table public.pois (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  kind text not null
    check (kind in ('stage', 'food', 'wc', 'water', 'medic', 'activation', 'info', 'entrance', 'exit', 'post')),
  description text,
  x numeric not null check (x between 0 and 1),
  y numeric not null check (y between 0 and 1),
  zone_id uuid references public.zones (id) on delete set null,
  is_public boolean not null default true
);
create index pois_event_idx on public.pois (event_id);

-- One row per exit poi. event_id is copied from the poi (trigger) for RLS and realtime filters.
create table public.gate_status (
  poi_id uuid primary key references public.pois (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  is_open boolean not null default true,
  queue_level text not null default 'low' check (queue_level in ('low', 'medium', 'high')),
  wait_min integer not null default 0 check (wait_min between 0 and 180),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index gate_status_event_idx on public.gate_status (event_id);

-- ---------- Crew ----------

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  post_poi_id uuid references public.pois (id) on delete set null,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);
create index shifts_event_idx on public.shifts (event_id);
create index shifts_team_idx on public.shifts (team_id);

-- event_id is copied from the shift (trigger) for RLS and realtime filters.
create table public.shift_assignments (
  shift_id uuid not null references public.shifts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  primary key (shift_id, user_id)
);
create index shift_assignments_user_idx on public.shift_assignments (user_id);
create index shift_assignments_event_idx on public.shift_assignments (event_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  shift_id uuid references public.shifts (id) on delete set null,
  team_id uuid references public.teams (id) on delete set null,
  assignee_id uuid references public.profiles (id) on delete set null,
  title text not null,
  description text,
  poi_id uuid references public.pois (id) on delete set null,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_at timestamptz
);
create index tasks_event_idx on public.tasks (event_id);
create index tasks_assignee_idx on public.tasks (assignee_id);
create index tasks_team_idx on public.tasks (team_id);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  category text not null
    check (category in ('medical', 'security', 'crowd', 'technical', 'lost_found', 'cleanliness', 'other')),
  description text not null,
  photo_path text,
  x numeric check (x between 0 and 1),
  y numeric check (y between 0 and 1),
  severity text check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'ack', 'resolved')),
  assigned_team_id uuid references public.teams (id) on delete set null,
  ai_suggestion jsonb,
  created_at timestamptz not null default now()
);
create index incidents_event_idx on public.incidents (event_id, created_at desc);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  title text not null,
  body text not null,
  priority text not null default 'info' check (priority in ('info', 'warning', 'critical')),
  -- { roles?: text[], team_ids?: uuid[], zone_ids?: uuid[], is_public?: boolean }
  audience jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index alerts_event_idx on public.alerts (event_id, created_at desc);

-- ---------- Cleanup ----------

create table public.cleanup_zones (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  zone_id uuid not null references public.zones (id) on delete cascade,
  required_volunteers integer not null default 0 check (required_volunteers >= 0),
  checklist jsonb not null default '[]'::jsonb,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'verified')),
  verified_by uuid references public.profiles (id) on delete set null,
  ai_plan jsonb,
  unique (event_id, zone_id)
);

-- event_id is copied from the cleanup zone (trigger) for RLS and realtime filters.
create table public.cleanup_assignments (
  id uuid primary key default gen_random_uuid(),
  cleanup_zone_id uuid not null references public.cleanup_zones (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  checklist_state jsonb not null default '{}'::jsonb,
  before_photo_path text,
  after_photo_path text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'verified')),
  done_at timestamptz,
  unique (cleanup_zone_id, user_id)
);
create index cleanup_assignments_event_idx on public.cleanup_assignments (event_id);
create index cleanup_assignments_user_idx on public.cleanup_assignments (user_id);

-- ---------- Line-up and activations ----------

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  genre text,
  image_url text,
  bio text
);
create index artists_event_idx on public.artists (event_id);

create table public.performances (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  artist_id uuid not null references public.artists (id) on delete cascade,
  stage_poi_id uuid not null references public.pois (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'delayed', 'live', 'done')),
  delay_min integer not null default 0 check (delay_min >= 0),
  check (ends_at > starts_at)
);
create index performances_event_idx on public.performances (event_id, starts_at);

create table public.activations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  brand text not null,
  title text not null,
  description text,
  poi_id uuid references public.pois (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  queue_level text not null default 'low' check (queue_level in ('low', 'medium', 'high')),
  image_url text
);
create index activations_event_idx on public.activations (event_id);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  performance_id uuid not null references public.performances (id) on delete cascade,
  primary key (user_id, performance_id)
);

-- ---------- About Last Night ----------

create table public.moments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  performance_id uuid references public.performances (id) on delete set null,
  -- Path in the `moments` bucket, or a full URL (demo placeholders).
  photo_path text not null,
  caption text,
  taken_at timestamptz not null default now(),
  is_highlight boolean not null default false,
  sort integer not null default 0,
  uploaded_by uuid references public.profiles (id) on delete set null
);
create index moments_event_idx on public.moments (event_id, sort);

create table public.recaps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  day date not null,
  title text not null,
  -- [{ moment_id, ai_caption }]
  slides jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  unique (event_id, day)
);

-- ---------- Info ----------

create table public.info_pages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  audience text not null check (audience in ('crew', 'public')),
  title text not null,
  body_md text not null default '',
  sort integer not null default 0
);
create index info_pages_event_idx on public.info_pages (event_id, audience, sort);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  role_label text not null,
  phone text not null,
  audience text not null check (audience in ('crew', 'public'))
);
create index contacts_event_idx on public.contacts (event_id, audience);

-- ---------- Triggers ----------

-- Every new auth user (crew or anonymous fan) gets a profile.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), 'Guest'),
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Copy event_id from the parent row so clients never have to send it.
create function public.set_event_id_from_shift() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.event_id := (select s.event_id from public.shifts s where s.id = new.shift_id);
  return new;
end;
$$;

create trigger shift_assignments_event_id
  before insert or update of shift_id on public.shift_assignments
  for each row execute function public.set_event_id_from_shift();

create function public.set_event_id_from_cleanup_zone() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.event_id := (select c.event_id from public.cleanup_zones c where c.id = new.cleanup_zone_id);
  return new;
end;
$$;

create trigger cleanup_assignments_event_id
  before insert or update of cleanup_zone_id on public.cleanup_assignments
  for each row execute function public.set_event_id_from_cleanup_zone();

create function public.set_event_id_from_poi() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.event_id := (select p.event_id from public.pois p where p.id = new.poi_id);
  return new;
end;
$$;

create trigger gate_status_event_id
  before insert or update of poi_id on public.gate_status
  for each row execute function public.set_event_id_from_poi();

-- Who changed a gate and when, set by the database.
create function public.touch_gate_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;

create trigger gate_status_touch
  before update on public.gate_status
  for each row execute function public.touch_gate_status();
