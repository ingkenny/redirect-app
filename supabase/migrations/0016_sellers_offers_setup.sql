-- Sellers, merchant offers (coupons) and the setup phase.
--   * new role 'seller': runs one or more activation stands (activations.seller_id);
--   * offers: coupons of a stand; the seller writes only the offers of their own stands;
--   * offer_claims: a fan activates an offer and gets a 6-character code; the seller redeems it;
--   * phase 'setup' before 'live'; cleanup_zones.kind = 'setup' | 'cleanup' (same screens and rules).
-- Same values as packages/shared/src/types/enums.ts.

-- ---------- Seller role ----------

alter table public.event_members drop constraint event_members_role_check;
alter table public.event_members add constraint event_members_role_check
  check (role in ('organizer', 'lead', 'staff', 'volunteer', 'seller'));
alter table public.invite_codes drop constraint invite_codes_role_check;
alter table public.invite_codes add constraint invite_codes_role_check
  check (role in ('organizer', 'lead', 'staff', 'volunteer', 'seller'));

alter table public.activations add column seller_id uuid references public.profiles (id) on delete set null;
create index activations_seller_idx on public.activations (seller_id);

-- The signed-in user is the seller of this stand.
create function public.is_seller_of(p_activation_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.activations a
    join public.event_members m on m.event_id = a.event_id and m.user_id = auth.uid() and m.role = 'seller'
    where a.id = p_activation_id and a.seller_id = auth.uid()
  );
$$;

-- Crew still report the queue of any stand; a seller only the queue of their own stands.
drop policy "activations: crew updates the queue" on public.activations;
create policy "activations: crew updates the queue" on public.activations
  for update to authenticated
  using (public.is_member(event_id) and (public.my_role(event_id) <> 'seller' or seller_id = auth.uid()))
  with check (public.is_member(event_id) and (public.my_role(event_id) <> 'seller' or seller_id = auth.uid()));

-- ---------- Setup phase and setup zones ----------

alter table public.events drop constraint events_phase_check;
alter table public.events add constraint events_phase_check
  check (phase in ('setup', 'live', 'exit', 'cleanup', 'ended'));

alter table public.cleanup_zones add column kind text not null default 'cleanup' check (kind in ('setup', 'cleanup'));
alter table public.cleanup_zones drop constraint cleanup_zones_event_id_zone_id_key;
alter table public.cleanup_zones add constraint cleanup_zones_event_zone_kind_key unique (event_id, zone_id, kind);

-- ---------- Offers ----------

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  activation_id uuid not null references public.activations (id) on delete cascade,
  title text not null,
  description text,
  value_label text not null,
  image_path text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  max_claims integer check (max_claims is null or max_claims > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index offers_event_idx on public.offers (event_id, starts_at);
create index offers_activation_idx on public.offers (activation_id);

-- event_id always follows the stand, so a seller can't file an offer under another event.
create function public.set_offer_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select a.event_id into new.event_id from public.activations a where a.id = new.activation_id;
  return new;
end;
$$;
create trigger offers_set_event before insert or update of activation_id, event_id on public.offers
  for each row execute function public.set_offer_event();

-- event_id is copied from the offer (trigger) for RLS and realtime filters.
create table public.offer_claims (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9]{6}$'),
  activated_at timestamptz not null default now(),
  redeemed_at timestamptz,
  unique (offer_id, user_id),
  unique (event_id, code)
);
create index offer_claims_user_idx on public.offer_claims (user_id);
create index offer_claims_event_idx on public.offer_claims (event_id);

create function public.set_offer_claim_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select o.event_id into new.event_id from public.offers o where o.id = new.offer_id;
  return new;
end;
$$;
create trigger offer_claims_set_event before insert on public.offer_claims
  for each row execute function public.set_offer_claim_event();

alter table public.offers enable row level security;
alter table public.offer_claims enable row level security;
grant select, insert, update, delete on public.offers, public.offer_claims to authenticated;

-- The signed-in user activated this offer (security definer: no policy recursion offers <-> offer_claims).
create function public.has_offer_claim(p_offer_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.offer_claims c where c.offer_id = p_offer_id and c.user_id = auth.uid());
$$;

-- A fan keeps seeing an offer they activated, even after the seller turns it off.
create policy "offers: active ones for all, everything for organizer and the stand's seller" on public.offers
  for select to authenticated
  using (is_active or public.is_organizer(event_id) or public.is_seller_of(activation_id) or public.has_offer_claim(id));
create policy "offers: organizer writes" on public.offers
  for all to authenticated using (public.is_organizer(event_id)) with check (public.is_organizer(event_id));
create policy "offers: seller writes own stand" on public.offers
  for all to authenticated
  using (public.is_seller_of(activation_id)) with check (public.is_seller_of(activation_id));

-- Claims are created and redeemed only through the functions below (no insert/update policy).
create policy "offer_claims: own, organizer and the stand's seller read" on public.offer_claims
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_organizer(event_id)
    or public.is_seller_of((select o.activation_id from public.offers o where o.id = offer_id))
  );
create policy "offer_claims: organizer deletes" on public.offer_claims
  for delete to authenticated using (public.is_organizer(event_id));

-- A signed-in user (anonymous fans included) activates an offer. Already activated: the same claim.
-- Errors: P0002 not found / not active, 22023 not started or over, 23514 no coupons left.
create function public.activate_offer(p_offer_id uuid) returns public.offer_claims
language plpgsql security definer set search_path = '' as $$
declare
  v_offer public.offers;
  v_claim public.offer_claims;
  v_code text;
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.' using errcode = '42501';
  end if;
  select * into v_offer from public.offers where id = p_offer_id and is_active for update;
  if not found then
    raise exception 'Offer not found.' using errcode = 'P0002';
  end if;
  select * into v_claim from public.offer_claims where offer_id = p_offer_id and user_id = auth.uid();
  if found then
    return v_claim;
  end if;
  if now() < v_offer.starts_at then
    raise exception 'This offer has not started yet.' using errcode = '22023';
  end if;
  if now() >= v_offer.ends_at then
    raise exception 'This offer is over.' using errcode = '22023';
  end if;
  if v_offer.max_claims is not null
     and (select count(*) from public.offer_claims where offer_id = p_offer_id) >= v_offer.max_claims then
    raise exception 'No coupons left for this offer.' using errcode = '23514';
  end if;
  loop
    v_code := (
      select string_agg(substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1), '')
      from generate_series(1, 6)
    );
    begin
      insert into public.offer_claims (offer_id, event_id, user_id, code)
      values (p_offer_id, v_offer.event_id, auth.uid(), v_code)
      returning * into v_claim;
      return v_claim;
    exception when unique_violation then
      -- same code already used in this event: try another one
      if exists (select 1 from public.offer_claims where offer_id = p_offer_id and user_id = auth.uid()) then
        select * into v_claim from public.offer_claims where offer_id = p_offer_id and user_id = auth.uid();
        return v_claim;
      end if;
    end;
  end loop;
end;
$$;

-- The stand's seller (or an organizer) redeems a code once.
-- Errors: P0002 unknown code, 42501 another stand's coupon, 23505 already used.
create function public.redeem_offer_code(p_event_id uuid, p_code text) returns public.offer_claims
language plpgsql security definer set search_path = '' as $$
declare
  v_claim public.offer_claims;
  v_activation uuid;
begin
  select * into v_claim from public.offer_claims
  where event_id = p_event_id and code = upper(btrim(p_code)) for update;
  if not found then
    raise exception 'Unknown code.' using errcode = 'P0002';
  end if;
  select o.activation_id into v_activation from public.offers o where o.id = v_claim.offer_id;
  if not (public.is_organizer(p_event_id) or public.is_seller_of(v_activation)) then
    raise exception 'This coupon belongs to another stand.' using errcode = '42501';
  end if;
  if v_claim.redeemed_at is not null then
    raise exception 'This coupon was already used.' using errcode = '23505';
  end if;
  update public.offer_claims set redeemed_at = now() where id = v_claim.id returning * into v_claim;
  return v_claim;
end;
$$;

revoke execute on function public.activate_offer(uuid) from public, anon;
revoke execute on function public.redeem_offer_code(uuid, text) from public, anon;
grant execute on function public.activate_offer(uuid) to authenticated;
grant execute on function public.redeem_offer_code(uuid, text) to authenticated;

alter publication supabase_realtime add table public.offers, public.offer_claims;
