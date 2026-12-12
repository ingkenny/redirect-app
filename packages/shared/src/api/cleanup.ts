import type {
  CleanupAssignment,
  CleanupChange,
  CleanupProgress,
  CleanupZone,
  MyCleanupAssignment,
  Unsubscribe,
  UploadFile,
} from '../types/domain';
import type { CleanupKind, CleanupPhotoKind, CleanupStatus } from '../types/enums';
import { newMockId } from '../mocks/ids';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { checklistStateSchema } from '../schemas/cleanup';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CLEANUP_ASSIGNMENT_COLUMNS, CLEANUP_ZONE_COLUMNS, withCleanupPhotoUrls } from './admin';
import { RedirectApiError, toApiError } from './errors';
import {
  channelName,
  findOrThrow,
  mockFileUrl,
  parseInput,
  requireMockMember,
  requireMockRole,
  requireUserId,
  requireWritten,
  uploadPhoto,
} from './helpers';
import { ZONE_COLUMNS, toZone } from './map';

export interface CleanupApi {
  /**
   * The signed-in volunteer's zone, checklist and progress; null if not assigned.
   * `kind`: 'setup' during the setup phase, 'cleanup' (default) after the festival. Everything else works the same.
   */
  getMyCleanupAssignment(eventId: string, kind?: CleanupKind): Promise<MyCleanupAssignment | null>;
  /** The assigned volunteer. `state` is the full checklist (item id -> checked). */
  updateCleanupChecklist(assignmentId: string, state: Record<string, boolean>): Promise<CleanupAssignment>;
  uploadCleanupPhoto(assignmentId: string, kind: CleanupPhotoKind, file: UploadFile): Promise<CleanupAssignment>;
  /** Fails unless every checklist item is checked and the "after" photo exists. */
  markAssignmentDone(assignmentId: string): Promise<CleanupAssignment>;
  /** Leads and organizers. */
  verifyCleanupZone(cleanupZoneId: string): Promise<CleanupZone>;
  /** Zones of one kind ('cleanup' by default) with status, assignments and overall percentage (dashboard map, lead view). */
  listCleanupProgress(eventId: string, kind?: CleanupKind): Promise<CleanupProgress>;
  /** Any change to cleanup zones or assignments; refetch what you show. */
  subscribeToCleanup(eventId: string, callback: (change: CleanupChange) => void): Unsubscribe;
}

type AssignmentRow = Omit<CleanupAssignment, 'before_photo_url' | 'after_photo_url'> & { event_id?: string };
export function realCleanup(client: SupabaseClient): CleanupApi {
  async function role(eventId: string): Promise<string | null> {
    const { data, error } = await client.rpc('my_role', { p_event_id: eventId });
    if (error) throw toApiError(error, 'Could not check your role');
    return (data as string | null) ?? null;
  }
  /** The assignment, if the user may change it (own one, or organizer). */
  async function editable(assignmentId: string): Promise<AssignmentRow & { event_id: string }> {
    const userId = await requireUserId(client);
    const { data, error } = await client
      .from('cleanup_assignments')
      .select(`${CLEANUP_ASSIGNMENT_COLUMNS}, event_id`)
      .eq('id', assignmentId)
      .maybeSingle();
    if (error) throw toApiError(error, 'Could not load the cleanup assignment');
    if (!data) throw new RedirectApiError('Cleanup assignment not found.', 'not_found');
    const row = data as AssignmentRow & { event_id: string };
    if (row.user_id !== userId && (await role(row.event_id)) !== 'organizer') {
      throw new RedirectApiError('This is not your cleanup zone.', 'forbidden');
    }
    return row;
  }
  // The zone status follows its assignments through a trigger (0005); 0014 limits what volunteers change.
  async function save(id: string, patch: Partial<AssignmentRow>): Promise<CleanupAssignment> {
    const { data, error } = await client
      .from('cleanup_assignments')
      .update(patch)
      .eq('id', id)
      .select(CLEANUP_ASSIGNMENT_COLUMNS);
    if (error?.code === '23514') throw new RedirectApiError(error.message, 'invalid_input', error);
    if (error) throw toApiError(error, 'Could not save your cleanup progress');
    const [row] = await withCleanupPhotoUrls(client, [requireWritten(data as AssignmentRow[] | null, 'Cleanup assignment')]);
    return row!;
  }
  const started = (a: AssignmentRow): CleanupStatus => (a.status === 'todo' ? 'in_progress' : a.status);

  return {
    async getMyCleanupAssignment(eventId, kind = 'cleanup') {
      const userId = await requireUserId(client);
      const { data, error } = await client
        .from('cleanup_assignments')
        .select(`${CLEANUP_ASSIGNMENT_COLUMNS}, cleanup_zone:cleanup_zones!inner(${CLEANUP_ZONE_COLUMNS}, zone:zones!inner(${ZONE_COLUMNS}))`)
        .eq('user_id', userId)
        .eq('event_id', eventId)
        .eq('cleanup_zone.kind', kind)
        .order('id')
        .limit(1)
        .maybeSingle();
      if (error) throw toApiError(error, 'Could not load your cleanup zone');
      if (!data) return null;
      const { cleanup_zone, ...row } = data as unknown as AssignmentRow & {
        cleanup_zone: CleanupZone & { zone: Record<string, unknown> };
      };
      const { zone, ...cz } = cleanup_zone;
      const [assignment] = await withCleanupPhotoUrls(client, [row]);
      return { assignment: assignment!, cleanup_zone: cz, zone: toZone(zone) };
    },
    async updateCleanupChecklist(assignmentId, state) {
      const checklist_state = parseInput(checklistStateSchema, state);
      const a = await editable(assignmentId);
      return save(a.id, { checklist_state, status: started(a) });
    },
    async uploadCleanupPhoto(assignmentId, kind, file) {
      if (kind !== 'before' && kind !== 'after') throw new RedirectApiError('Unknown photo kind.', 'invalid_input');
      const a = await editable(assignmentId);
      const path = await uploadPhoto(client, 'cleanup-photos', a.event_id, file);
      return save(a.id, { [kind === 'before' ? 'before_photo_path' : 'after_photo_path']: path, status: started(a) });
    },
    async markAssignmentDone(assignmentId) {
      const a = await editable(assignmentId);
      const { data: zone, error } = await client
        .from('cleanup_zones')
        .select('checklist')
        .eq('id', a.cleanup_zone_id)
        .single();
      if (error) throw toApiError(error, 'Could not load the cleanup zone');
      const missing = (zone.checklist as CleanupZone['checklist']).filter((item) => !a.checklist_state[item.id]);
      if (missing.length) {
        throw new RedirectApiError(`Finish the checklist first: ${missing.map((m) => m.label).join(', ')}.`, 'invalid_input');
      }
      if (!a.after_photo_path) throw new RedirectApiError('Add an "after" photo first.', 'invalid_input');
      return save(a.id, { status: 'done', done_at: new Date().toISOString() });
    },
    async verifyCleanupZone(cleanupZoneId) {
      const userId = await requireUserId(client);
      const { data, error } = await client
        .from('cleanup_zones')
        .update({ status: 'verified', verified_by: userId })
        .eq('id', cleanupZoneId)
        .select(CLEANUP_ZONE_COLUMNS);
      if (error) throw toApiError(error, 'Could not verify the zone');
      return requireWritten(data as CleanupZone[] | null, 'Cleanup zone');
    },
    // Volunteers only see their own assignments (RLS); leads and organizers see all of them.
    async listCleanupProgress(eventId, kind = 'cleanup') {
      if (!(await role(eventId))) throw new RedirectApiError('This is only available to the crew.', 'forbidden');
      const [zones, assignments] = await Promise.all([
        client
          .from('cleanup_zones')
          .select(`${CLEANUP_ZONE_COLUMNS}, zone:zones!inner(${ZONE_COLUMNS})`)
          .eq('event_id', eventId)
          .eq('kind', kind)
          .order('id'),
        client.from('cleanup_assignments').select(CLEANUP_ASSIGNMENT_COLUMNS).eq('event_id', eventId).order('id'),
      ]);
      if (zones.error) throw toApiError(zones.error, 'Could not load the cleanup zones');
      if (assignments.error) throw toApiError(assignments.error, 'Could not load the cleanup assignments');
      const withUrls = await withCleanupPhotoUrls(client, (assignments.data ?? []) as AssignmentRow[]);
      const list = (zones.data ?? []).map((row) => {
        const { zone, ...cleanup_zone } = row as unknown as CleanupZone & { zone: Record<string, unknown> };
        return {
          cleanup_zone: cleanup_zone as CleanupZone,
          zone: toZone(zone),
          assignments: withUrls.filter((x) => x.cleanup_zone_id === cleanup_zone.id),
        };
      });
      const finished = list.filter((z) => z.cleanup_zone.status === 'done' || z.cleanup_zone.status === 'verified');
      return {
        event_id: eventId,
        percent_done: list.length ? Math.round((finished.length / list.length) * 100) : 0,
        zones: list,
      };
    },
    subscribeToCleanup(eventId, callback) {
      const channel = client.channel(channelName(`cleanup:${eventId}`));
      for (const table of ['cleanup_zones', 'cleanup_assignments'] as const) {
        channel.on(
          'postgres_changes',
          { event: '*', schema: 'public', table, filter: `event_id=eq.${eventId}` },
          (payload) => {
            const id = ((payload.new as { id?: string })?.id ?? (payload.old as { id?: string })?.id) as string | undefined;
            if (id) callback({ table, id });
          },
        );
      }
      channel.subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}
export function mockCleanup(store: MockStore = mockStore): CleanupApi {
  function zoneEvent(cleanupZoneId: string) {
    return store.cleanupZones.find((c) => c.id === cleanupZoneId)?.event_id;
  }

  function myAssignment(assignmentId: string): CleanupAssignment {
    const me = requireMockMember(store);
    const assignment = findOrThrow(store.cleanupAssignments, (a) => a.id === assignmentId, 'Cleanup assignment');
    if (assignment.user_id !== me.user_id && me.role !== 'organizer') {
      throw new RedirectApiError('This is not your cleanup zone.', 'forbidden');
    }
    return assignment;
  }

  /** A zone is in progress as soon as someone starts, done when all its assignments are done. */
  function refreshZoneStatus(cleanupZoneId: string) {
    const zone = store.cleanupZones.find((c) => c.id === cleanupZoneId);
    if (!zone || zone.status === 'verified') return;
    const assignments = store.cleanupAssignments.filter((a) => a.cleanup_zone_id === cleanupZoneId);
    let status: CleanupStatus = 'todo';
    if (assignments.length && assignments.every((a) => a.status === 'done')) status = 'done';
    else if (assignments.some((a) => a.status !== 'todo')) status = 'in_progress';
    if (status !== zone.status) {
      store.cleanupZones = store.cleanupZones.map((c) => (c.id === zone.id ? { ...c, status } : c));
      emit(store, 'cleanup', { table: 'cleanup_zones', id: zone.id });
    }
  }

  function saveAssignment(updated: CleanupAssignment): CleanupAssignment {
    store.cleanupAssignments = store.cleanupAssignments.map((a) => (a.id === updated.id ? updated : a));
    emit(store, 'cleanup', { table: 'cleanup_assignments', id: updated.id });
    refreshZoneStatus(updated.cleanup_zone_id);
    return updated;
  }

  const started = (a: CleanupAssignment): CleanupStatus => (a.status === 'todo' ? 'in_progress' : a.status);

  return {
    async getMyCleanupAssignment(eventId, kind = 'cleanup') {
      await delay();
      const me = requireMockMember(store);
      const zoneOf = (id: string) => store.cleanupZones.find((c) => c.id === id);
      const assignment = store.cleanupAssignments
        .filter((a) => a.user_id === me.user_id && zoneOf(a.cleanup_zone_id)?.event_id === eventId && zoneOf(a.cleanup_zone_id)?.kind === kind)
        .sort((a, b) => a.id.localeCompare(b.id))[0];
      if (!assignment) return null;
      const cleanup_zone = findOrThrow(store.cleanupZones, (c) => c.id === assignment.cleanup_zone_id, 'Cleanup zone');
      const zone = findOrThrow(store.zones, (z) => z.id === cleanup_zone.zone_id, 'Zone');
      return { assignment, cleanup_zone, zone };
    },

    async updateCleanupChecklist(assignmentId, state) {
      await delay();
      const assignment = myAssignment(assignmentId);
      const checklist_state = parseInput(checklistStateSchema, state);
      return saveAssignment({ ...assignment, checklist_state, status: started(assignment) });
    },

    async uploadCleanupPhoto(assignmentId, kind, file) {
      await delay();
      const assignment = myAssignment(assignmentId);
      const path = `mock/${newMockId()}.jpg`;
      const url = mockFileUrl(file, `${kind} photo`);
      return saveAssignment({
        ...assignment,
        ...(kind === 'before'
          ? { before_photo_path: path, before_photo_url: url }
          : { after_photo_path: path, after_photo_url: url }),
        status: started(assignment),
      });
    },

    async markAssignmentDone(assignmentId) {
      await delay();
      const assignment = myAssignment(assignmentId);
      const zone = findOrThrow(store.cleanupZones, (c) => c.id === assignment.cleanup_zone_id, 'Cleanup zone');
      const missing = zone.checklist.filter((item) => !assignment.checklist_state[item.id]);
      if (missing.length) {
        throw new RedirectApiError(`Finish the checklist first: ${missing.map((m) => m.label).join(', ')}.`, 'invalid_input');
      }
      if (!assignment.after_photo_path) throw new RedirectApiError('Add an "after" photo first.', 'invalid_input');
      return saveAssignment({ ...assignment, status: 'done', done_at: nowIso() });
    },

    async verifyCleanupZone(cleanupZoneId) {
      await delay();
      const me = requireMockRole(store, ['organizer', 'lead']);
      const zone = findOrThrow(store.cleanupZones, (c) => c.id === cleanupZoneId, 'Cleanup zone');
      const updated: CleanupZone = { ...zone, status: 'verified', verified_by: me.user_id };
      store.cleanupZones = store.cleanupZones.map((c) => (c.id === zone.id ? updated : c));
      emit(store, 'cleanup', { table: 'cleanup_zones', id: zone.id });
      return updated;
    },

    async listCleanupProgress(eventId, kind = 'cleanup') {
      await delay();
      requireMockMember(store);
      const zones = store.cleanupZones
        .filter((c) => c.event_id === eventId && c.kind === kind)
        .map((cleanup_zone) => ({
          cleanup_zone,
          zone: findOrThrow(store.zones, (z) => z.id === cleanup_zone.zone_id, 'Zone'),
          assignments: store.cleanupAssignments.filter((a) => a.cleanup_zone_id === cleanup_zone.id),
        }));
      const finished = zones.filter((z) => z.cleanup_zone.status === 'done' || z.cleanup_zone.status === 'verified');
      return {
        event_id: eventId,
        percent_done: zones.length ? Math.round((finished.length / zones.length) * 100) : 0,
        zones,
      };
    },

    subscribeToCleanup(eventId, callback) {
      return listen(store, 'cleanup', (change) => {
        const id =
          change.table === 'cleanup_zones'
            ? change.id
            : store.cleanupAssignments.find((a) => a.id === change.id)?.cleanup_zone_id;
        if (id && zoneEvent(id) === eventId) callback(change);
      });
    },
  };
}
