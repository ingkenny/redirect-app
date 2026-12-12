-- Tables the apps listen to with postgres_changes (RLS still applies to what each client receives).
alter publication supabase_realtime add table
  public.events,
  public.alerts,
  public.incidents,
  public.performances,
  public.activations,
  public.shift_assignments,
  public.gate_status,
  public.cleanup_zones,
  public.cleanup_assignments;
