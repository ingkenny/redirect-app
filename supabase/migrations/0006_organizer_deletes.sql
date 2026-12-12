-- Organizers can delete incidents and alerts of their own event
-- (wrong or duplicate reports, alerts sent by mistake). Nobody else can delete.

create policy "incidents: organizer deletes" on public.incidents
  for delete to authenticated using (public.is_organizer(event_id));

create policy "alerts: organizer deletes" on public.alerts
  for delete to authenticated using (public.is_organizer(event_id));
