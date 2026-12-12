-- RLS lets assignees update their own task and crew update their own shift assignment,
-- but RLS can't limit WHICH columns change. These triggers do:
--   * tasks: the assignee may change `status` only; the lead or organizer may change anything;
--   * shift_assignments: the person may change check-in / check-out only.
-- No signed-in user (service role, SQL editor, seed) means no limit.

create function public.guard_task_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or public.can_manage_team(old.event_id, old.team_id) then
    return new;
  end if;
  if (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
    raise exception 'Only the team lead can change this task.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger tasks_guard_update before update on public.tasks
  for each row execute function public.guard_task_update();

create function public.guard_shift_assignment_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null
     or public.can_manage_team(old.event_id, (select s.team_id from public.shifts s where s.id = old.shift_id)) then
    return new;
  end if;
  if (to_jsonb(new) - 'checked_in_at' - 'checked_out_at') is distinct from
     (to_jsonb(old) - 'checked_in_at' - 'checked_out_at') then
    raise exception 'You can only check in or out.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger shift_assignments_guard_update before update on public.shift_assignments
  for each row execute function public.guard_shift_assignment_update();
