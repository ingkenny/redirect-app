-- Push notifications for alerts (Edge Function send-push).
--   * alerts.pushed_at: set once by send-push, so calling it twice never sends twice;
--   * alert_push_tokens(alert_id): Expo push tokens of everyone the alert is for. Same rules as
--     alert_visible() / matchesAudience(), but for every user instead of the signed-in one.
--     Public alerts go to everyone with a token (fans have no membership). Service role only.

alter table public.alerts add column pushed_at timestamptz;

create function public.alert_push_tokens(p_alert_id uuid) returns table (push_token text)
language sql stable security definer set search_path = '' as $$
  with a as (
    select event_id, audience from public.alerts where id = p_alert_id
  ),
  crew as (
    select m.user_id, m.role, m.team_id,
      (select p.zone_id
         from public.shifts s
         join public.shift_assignments sa on sa.shift_id = s.id
         join public.pois p on p.id = s.post_poi_id
        where s.event_id = m.event_id and sa.user_id = m.user_id and now() >= s.starts_at and now() < s.ends_at
        limit 1) as zone_id
    from public.event_members m, a
    where m.event_id = a.event_id
  )
  select distinct pr.push_token
  from public.profiles pr, a
  where pr.push_token is not null
    and (
      coalesce((a.audience ->> 'is_public')::boolean, false)
      or exists (
        select 1 from crew c
        where c.user_id = pr.id
          and (
            c.role = 'organizer'
            or (
              (jsonb_array_length(coalesce(a.audience -> 'roles', '[]')) = 0 or (a.audience -> 'roles') ? c.role)
              and (jsonb_array_length(coalesce(a.audience -> 'team_ids', '[]')) = 0
                   or coalesce((a.audience -> 'team_ids') ? (c.team_id::text), false))
              and (jsonb_array_length(coalesce(a.audience -> 'zone_ids', '[]')) = 0
                   or coalesce((a.audience -> 'zone_ids') ? (c.zone_id::text), false))
            )
          )
      )
    );
$$;

revoke execute on function public.alert_push_tokens(uuid) from public, anon, authenticated;
grant execute on function public.alert_push_tokens(uuid) to service_role;
