import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CurrentShift,
  PersonContact,
  Poi,
  Profile,
  Shift,
  ShiftAssignment,
  ShiftRecap,
  Task,
  Team,
  TeamStatus,
  Unsubscribe,
} from '../types/domain';
import type { Role, TaskStatus } from '../types/enums';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { isNow } from '../utils/time';
import { RedirectApiError, toApiError } from './errors';
import { channelName, findOrThrow, requireMockMember, requireUserId, requireWritten } from './helpers';

export interface CrewApi {
  /** The shift happening now, or else the next one today; null if none. */
  getMyCurrentShift(eventId: string): Promise<CurrentShift | null>;
  listMyTasks(eventId: string): Promise<Task[]>;
  /** The assignee, their lead or an organizer. */
  updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task>;
  /** Every task of the team (any assignee, or none), by due time. Leads (own team) and organizers. */
  listTeamTasks(teamId: string): Promise<Task[]>;
  /** Leads (any task of their team) and organizers. `null` unassigns. */
  reassignTask(taskId: string, assigneeId: string | null): Promise<Task>;
  /** `scannedPoiId` is the QR payload; if given it must be the shift's post. */
  checkIn(shiftId: string, scannedPoiId?: string): Promise<ShiftAssignment>;
  checkOut(shiftId: string): Promise<ShiftAssignment>;
  /** Leads (own team) and organizers. */
  listTeamStatus(teamId: string): Promise<TeamStatus>;
  getMyShiftRecap(eventId: string): Promise<ShiftRecap>;
  /** Fires when anyone in the event checks in or out (dashboard, lead team view). */
  subscribeToCheckIns(eventId: string, callback: (assignment: ShiftAssignment) => void): Unsubscribe;
}

const HOUR = 60 * 60 * 1000;

const contact = (p: Profile | undefined): PersonContact | null =>
  p ? { id: p.id, display_name: p.display_name, phone: p.phone } : null;

const SHIFT_COLUMNS = 'id, event_id, team_id, post_poi_id, title, starts_at, ends_at';
const ASSIGNMENT_COLUMNS = 'shift_id, user_id, checked_in_at, checked_out_at';
const TASK_COLUMNS = 'id, event_id, shift_id, team_id, assignee_id, title, description, poi_id, status, priority, due_at';
const TEAM_COLUMNS = 'id, event_id, name, color, lead_id';
const CONTACT_COLUMNS = 'id, display_name, phone';
const POI_COLUMNS = 'id, event_id, name, kind, description, x, y, zone_id, is_public';

type AssignmentWithShift = ShiftAssignment & { shift: Shift };

const toAssignment = (row: Record<string, unknown>): ShiftAssignment => ({
  shift_id: row.shift_id as string,
  user_id: row.user_id as string,
  checked_in_at: (row.checked_in_at as string | null) ?? null,
  checked_out_at: (row.checked_out_at as string | null) ?? null,
});

const toPoi = (row: Record<string, unknown> | null): Poi | null =>
  row ? { ...(row as unknown as Poi), x: Number(row.x), y: Number(row.y) } : null;

export function realCrew(client: SupabaseClient): CrewApi {
  async function canManageTeam(eventId: string, teamId: string): Promise<boolean> {
    const { data, error } = await client.rpc('can_manage_team', { p_event_id: eventId, p_team_id: teamId });
    if (error) throw toApiError(error, 'Could not check your role');
    return data === true;
  }

  async function myAssignments(userIds: string[], eventId: string): Promise<AssignmentWithShift[]> {
    const { data, error } = await client
      .from('shift_assignments')
      .select(`${ASSIGNMENT_COLUMNS}, shift:shifts!inner(${SHIFT_COLUMNS})`)
      .eq('event_id', eventId)
      .in('user_id', userIds);
    if (error) throw toApiError(error, 'Could not load the shifts');
    return (data ?? []).map((row) => ({ ...toAssignment(row), shift: row.shift as unknown as Shift }));
  }

  async function setMyAssignment(shiftId: string, patch: Partial<ShiftAssignment>): Promise<ShiftAssignment> {
    const userId = await requireUserId(client);
    const { data, error } = await client
      .from('shift_assignments')
      .update(patch)
      .eq('shift_id', shiftId)
      .eq('user_id', userId)
      .select(ASSIGNMENT_COLUMNS);
    if (error) throw toApiError(error, 'Could not save your check-in');
    return toAssignment(requireWritten(data, 'Your assignment on this shift', 'not_found'));
  }

  return {
    async getMyCurrentShift(eventId) {
      const userId = await requireUserId(client);
      const now = Date.now();
      const mine = await myAssignments([userId], eventId);
      const current =
        mine.find((a) => isNow(a.shift, now)) ??
        mine
          .filter((a) => new Date(a.shift.starts_at).getTime() > now)
          .sort((a, b) => a.shift.starts_at.localeCompare(b.shift.starts_at))[0];
      if (!current) return null;
      const { shift, ...assignment } = current;

      const [team, post] = await Promise.all([
        client
          .from('teams')
          .select(`${TEAM_COLUMNS}, lead:profiles(${CONTACT_COLUMNS})`)
          .eq('id', shift.team_id)
          .single(),
        shift.post_poi_id
          ? client.from('pois').select(POI_COLUMNS).eq('id', shift.post_poi_id).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (team.error) throw toApiError(team.error, 'Could not load your team');
      if (post.error) throw toApiError(post.error, 'Could not load your post');
      const { lead, ...teamRow } = team.data as unknown as Team & { lead: PersonContact | null };
      return { shift, assignment, post: toPoi(post.data), team: teamRow, lead: lead ?? null };
    },

    async listMyTasks(eventId) {
      const userId = await requireUserId(client);
      const { data, error } = await client
        .from('tasks')
        .select(TASK_COLUMNS)
        .eq('event_id', eventId)
        .eq('assignee_id', userId)
        .order('due_at', { ascending: true, nullsFirst: false });
      if (error) throw toApiError(error, 'Could not load your tasks');
      return (data ?? []) as Task[];
    },

    async listTeamTasks(teamId) {
      const { data: team, error } = await client.from('teams').select('event_id').eq('id', teamId).maybeSingle();
      if (error) throw toApiError(error, 'Could not load the team');
      if (!team || !(await canManageTeam(team.event_id as string, teamId))) {
        throw new RedirectApiError('Only the team lead can see this.', 'forbidden');
      }
      const { data, error: tasksError } = await client
        .from('tasks')
        .select(TASK_COLUMNS)
        .eq('team_id', teamId)
        .order('due_at', { ascending: true, nullsFirst: false })
        .order('id');
      if (tasksError) throw toApiError(tasksError, 'Could not load the team tasks');
      return (data ?? []) as Task[];
    },

    async updateTaskStatus(taskId, status) {
      const { data, error } = await client.from('tasks').update({ status }).eq('id', taskId).select(TASK_COLUMNS);
      if (error) throw toApiError(error, 'Could not update the task');
      return requireWritten(data as Task[] | null, 'Task');
    },

    // RLS lets the assignee update the row; a trigger (0007) stops them changing anything but status.
    async reassignTask(taskId, assigneeId) {
      const { data, error } = await client
        .from('tasks')
        .update({ assignee_id: assigneeId })
        .eq('id', taskId)
        .select(TASK_COLUMNS);
      if (error) throw toApiError(error, 'Could not reassign the task');
      return requireWritten(data as Task[] | null, 'Task');
    },

    async checkIn(shiftId, scannedPoiId) {
      const { data: shift, error } = await client.from('shifts').select('post_poi_id').eq('id', shiftId).maybeSingle();
      if (error) throw toApiError(error, 'Could not load the shift');
      if (!shift) throw new RedirectApiError('Shift not found.', 'not_found');
      if (scannedPoiId && shift.post_poi_id && scannedPoiId !== shift.post_poi_id) {
        throw new RedirectApiError('This QR code belongs to another post.', 'invalid_input');
      }
      return setMyAssignment(shiftId, { checked_in_at: new Date().toISOString(), checked_out_at: null });
    },

    async checkOut(shiftId) {
      return setMyAssignment(shiftId, { checked_out_at: new Date().toISOString() });
    },

    async listTeamStatus(teamId) {
      const { data: team, error } = await client.from('teams').select(TEAM_COLUMNS).eq('id', teamId).maybeSingle();
      if (error) throw toApiError(error, 'Could not load the team');
      if (!team || !(await canManageTeam(team.event_id, teamId))) {
        throw new RedirectApiError('Only the team lead can see this.', 'forbidden');
      }
      const { data: members, error: membersError } = await client
        .from('event_members')
        .select(`user_id, role, profile:profiles(${CONTACT_COLUMNS})`)
        .eq('event_id', team.event_id)
        .eq('team_id', teamId);
      if (membersError) throw toApiError(membersError, 'Could not load the team members');
      const userIds = (members ?? []).map((m) => m.user_id as string);
      if (userIds.length === 0) return { team: team as Team, members: [] };

      const [assignments, openTasks] = await Promise.all([
        myAssignments(userIds, team.event_id),
        client.from('tasks').select('assignee_id').in('assignee_id', userIds).neq('status', 'done'),
      ]);
      if (openTasks.error) throw toApiError(openTasks.error, 'Could not load the team tasks');
      const now = Date.now();
      return {
        team: team as Team,
        members: (members ?? []).map((m) => {
          const current = assignments.find((a) => a.user_id === m.user_id && isNow(a.shift, now));
          return {
            profile: m.profile as unknown as PersonContact,
            role: m.role as Role,
            current_shift: current?.shift ?? null,
            checked_in: !!current?.checked_in_at && !current.checked_out_at,
            open_tasks: (openTasks.data ?? []).filter((t) => t.assignee_id === m.user_id).length,
          };
        }),
      };
    },

    async getMyShiftRecap(eventId) {
      const userId = await requireUserId(client);
      const now = Date.now();
      const countOf = (table: string, filters: Record<string, string>) => {
        let q = client.from(table).select('*', { count: 'exact', head: true }).eq('event_id', eventId);
        for (const [k, v] of Object.entries(filters)) q = q.eq(k, v);
        return q;
      };
      const [assignments, tasks, incidents, cleaned, profile] = await Promise.all([
        myAssignments([userId], eventId),
        countOf('tasks', { assignee_id: userId, status: 'done' }),
        countOf('incidents', { reporter_id: userId }),
        client
          .from('cleanup_assignments')
          .select('cleanup_zone:cleanup_zones(zone:zones(name))')
          .eq('event_id', eventId)
          .eq('user_id', userId)
          .in('status', ['done', 'verified'])
          .limit(1)
          .maybeSingle(),
        client.from('profiles').select('display_name').eq('id', userId).maybeSingle(),
      ]);
      for (const r of [tasks, incidents, cleaned, profile]) {
        if (r.error) throw toApiError(r.error, 'Could not load your recap');
      }
      const hoursMs = assignments
        .filter((a) => a.checked_in_at)
        .reduce((sum, a) => {
          const end = a.checked_out_at ? new Date(a.checked_out_at).getTime() : now;
          return sum + Math.max(0, end - new Date(a.checked_in_at!).getTime());
        }, 0);
      const zone = (cleaned.data as { cleanup_zone: { zone: { name: string } | null } | null } | null)?.cleanup_zone
        ?.zone;
      const name = (profile.data?.display_name as string | undefined)?.split(' ')[0] ?? 'there';
      return {
        hours_worked: Math.round((hoursMs / HOUR) * 10) / 10,
        tasks_closed: tasks.count ?? 0,
        incidents_reported: incidents.count ?? 0,
        zone_cleaned: zone?.name ?? null,
        thank_you_note: `Thank you, ${name}! Echo Fields ran smoothly because of you.`,
      };
    },

    subscribeToCheckIns(eventId, callback) {
      const channel = client
        .channel(channelName(`shift_assignments:${eventId}`))
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'shift_assignments', filter: `event_id=eq.${eventId}` },
          (payload) => callback(toAssignment(payload.new as Record<string, unknown>)),
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockCrew(store: MockStore = mockStore): CrewApi {
  const shiftEvent = (shiftId: string) => store.shifts.find((s) => s.id === shiftId)?.event_id;

  function canManageTeam(teamId: string | null): boolean {
    const me = requireMockMember(store);
    if (me.role === 'organizer') return true;
    return me.role === 'lead' && teamId !== null && me.team_id === teamId;
  }

  function setAssignment(shiftId: string, patch: Partial<ShiftAssignment>): ShiftAssignment {
    const me = requireMockMember(store);
    const current = findOrThrow(
      store.assignments,
      (a) => a.shift_id === shiftId && a.user_id === me.user_id,
      'Your assignment on this shift',
    );
    const updated = { ...current, ...patch };
    store.assignments = store.assignments.map((a) => (a === current ? updated : a));
    if (shiftEvent(shiftId)) emit(store, 'checkIns', updated);
    return updated;
  }

  return {
    async getMyCurrentShift(eventId) {
      await delay();
      const me = requireMockMember(store);
      const now = Date.now();
      const mine = store.assignments
        .filter((a) => a.user_id === me.user_id)
        .map((assignment) => ({ assignment, shift: store.shifts.find((s) => s.id === assignment.shift_id) }))
        .filter((x): x is { assignment: ShiftAssignment; shift: NonNullable<typeof x.shift> } =>
          x.shift !== undefined && x.shift.event_id === eventId,
        );
      const current =
        mine.find((x) => isNow(x.shift, now)) ??
        mine
          .filter((x) => new Date(x.shift.starts_at).getTime() > now)
          .sort((a, b) => a.shift.starts_at.localeCompare(b.shift.starts_at))[0];
      if (!current) return null;
      const team = findOrThrow(store.teams, (t) => t.id === current.shift.team_id, 'Team');
      return {
        shift: current.shift,
        assignment: current.assignment,
        post: store.pois.find((p) => p.id === current.shift.post_poi_id) ?? null,
        team,
        lead: contact(store.profiles.find((p) => p.id === team.lead_id)),
      };
    },

    async listMyTasks(eventId) {
      await delay();
      const me = requireMockMember(store);
      return store.tasks.filter((t) => t.event_id === eventId && t.assignee_id === me.user_id);
    },

    async listTeamTasks(teamId) {
      await delay();
      if (!canManageTeam(teamId)) throw new RedirectApiError('Only the team lead can see this.', 'forbidden');
      const due = (t: Task) => t.due_at ?? '\uffff';
      return store.tasks
        .filter((t) => t.team_id === teamId)
        .sort((a, b) => due(a).localeCompare(due(b)) || a.id.localeCompare(b.id));
    },

    async updateTaskStatus(taskId, status) {
      await delay();
      const me = requireMockMember(store);
      const task = findOrThrow(store.tasks, (t) => t.id === taskId, 'Task');
      if (task.assignee_id !== me.user_id && !canManageTeam(task.team_id)) {
        throw new RedirectApiError("You can't change this task.", 'forbidden');
      }
      const updated = { ...task, status };
      store.tasks = store.tasks.map((t) => (t.id === taskId ? updated : t));
      return updated;
    },

    async reassignTask(taskId, assigneeId) {
      await delay();
      const task = findOrThrow(store.tasks, (t) => t.id === taskId, 'Task');
      if (!canManageTeam(task.team_id)) throw new RedirectApiError('Only the team lead can reassign.', 'forbidden');
      const updated = { ...task, assignee_id: assigneeId };
      store.tasks = store.tasks.map((t) => (t.id === taskId ? updated : t));
      return updated;
    },

    async checkIn(shiftId, scannedPoiId) {
      await delay();
      const shift = findOrThrow(store.shifts, (s) => s.id === shiftId, 'Shift');
      if (scannedPoiId && shift.post_poi_id && scannedPoiId !== shift.post_poi_id) {
        throw new RedirectApiError('This QR code belongs to another post.', 'invalid_input');
      }
      return setAssignment(shiftId, { checked_in_at: nowIso(), checked_out_at: null });
    },

    async checkOut(shiftId) {
      await delay();
      return setAssignment(shiftId, { checked_out_at: nowIso() });
    },

    async listTeamStatus(teamId) {
      await delay();
      if (!canManageTeam(teamId)) throw new RedirectApiError('Only the team lead can see this.', 'forbidden');
      const team = findOrThrow(store.teams, (t) => t.id === teamId, 'Team');
      const now = Date.now();
      const members = store.memberships
        .filter((m) => m.event_id === team.event_id && m.team_id === teamId)
        .map((m) => {
          const profile = contact(store.profiles.find((p) => p.id === m.user_id))!;
          const assignments = store.assignments.filter((a) => a.user_id === m.user_id);
          const currentAssignment = assignments.find((a) => {
            const s = store.shifts.find((x) => x.id === a.shift_id);
            return s !== undefined && isNow(s, now);
          });
          return {
            profile,
            role: m.role,
            current_shift: store.shifts.find((s) => s.id === currentAssignment?.shift_id) ?? null,
            checked_in: !!currentAssignment?.checked_in_at && !currentAssignment.checked_out_at,
            open_tasks: store.tasks.filter((t) => t.assignee_id === m.user_id && t.status !== 'done').length,
          };
        });
      return { team, members };
    },

    async getMyShiftRecap(eventId) {
      await delay();
      const me = requireMockMember(store);
      const now = Date.now();
      const hoursMs = store.assignments
        .filter((a) => a.user_id === me.user_id && a.checked_in_at && shiftEvent(a.shift_id) === eventId)
        .reduce((sum, a) => {
          const end = a.checked_out_at ? new Date(a.checked_out_at).getTime() : now;
          return sum + Math.max(0, end - new Date(a.checked_in_at!).getTime());
        }, 0);
      const cleaned = store.cleanupAssignments.find(
        (a) => a.user_id === me.user_id && (a.status === 'done' || a.status === 'verified'),
      );
      const cleanedZone = cleaned
        ? store.zones.find((z) => z.id === store.cleanupZones.find((c) => c.id === cleaned.cleanup_zone_id)?.zone_id)
        : undefined;
      const name = store.profiles.find((p) => p.id === me.user_id)?.display_name.split(' ')[0] ?? 'there';
      return {
        hours_worked: Math.round((hoursMs / HOUR) * 10) / 10,
        tasks_closed: store.tasks.filter((t) => t.event_id === eventId && t.assignee_id === me.user_id && t.status === 'done').length,
        incidents_reported: store.incidents.filter((i) => i.event_id === eventId && i.reporter_id === me.user_id).length,
        zone_cleaned: cleanedZone?.name ?? null,
        thank_you_note: `Thank you, ${name}! Echo Fields ran smoothly because of you.`,
      };
    },

    subscribeToCheckIns(eventId, callback) {
      return listen(store, 'checkIns', (a) => {
        if (shiftEvent(a.shift_id) === eventId) callback(a);
      });
    },
  };
}
