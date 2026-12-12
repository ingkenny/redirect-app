import type {
  CurrentShift,
  PersonContact,
  Profile,
  ShiftAssignment,
  ShiftRecap,
  Task,
  TeamStatus,
  Unsubscribe,
} from '../types/domain';
import type { TaskStatus } from '../types/enums';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { isNow } from '../utils/time';
import { RedirectApiError } from './errors';
import { findOrThrow, requireMockMember } from './helpers';

export interface CrewApi {
  /** The shift happening now, or else the next one today; null if none. */
  getMyCurrentShift(eventId: string): Promise<CurrentShift | null>;
  listMyTasks(eventId: string): Promise<Task[]>;
  /** The assignee, their lead or an organizer. */
  updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task>;
  /** Leads (own team) and organizers. `null` unassigns. */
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
