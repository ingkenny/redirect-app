import type {
  CleanupAssignment,
  CleanupChange,
  CleanupProgress,
  CleanupZone,
  MyCleanupAssignment,
  Unsubscribe,
  UploadFile,
} from '../types/domain';
import type { CleanupPhotoKind, CleanupStatus } from '../types/enums';
import { newMockId } from '../mocks/ids';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { checklistStateSchema } from '../schemas/cleanup';
import { RedirectApiError } from './errors';
import { findOrThrow, mockFileUrl, parseInput, requireMockMember, requireMockRole } from './helpers';

export interface CleanupApi {
  /** The signed-in volunteer's zone, checklist and progress; null if not assigned. */
  getMyCleanupAssignment(eventId: string): Promise<MyCleanupAssignment | null>;
  /** The assigned volunteer. `state` is the full checklist (item id -> checked). */
  updateCleanupChecklist(assignmentId: string, state: Record<string, boolean>): Promise<CleanupAssignment>;
  uploadCleanupPhoto(assignmentId: string, kind: CleanupPhotoKind, file: UploadFile): Promise<CleanupAssignment>;
  /** Fails unless every checklist item is checked and the "after" photo exists. */
  markAssignmentDone(assignmentId: string): Promise<CleanupAssignment>;
  /** Leads and organizers. */
  verifyCleanupZone(cleanupZoneId: string): Promise<CleanupZone>;
  /** All zones with status, assignments and overall percentage (dashboard map, lead view). */
  listCleanupProgress(eventId: string): Promise<CleanupProgress>;
  /** Any change to cleanup zones or assignments; refetch what you show. */
  subscribeToCleanup(eventId: string, callback: (change: CleanupChange) => void): Unsubscribe;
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
    async getMyCleanupAssignment(eventId) {
      await delay();
      const me = requireMockMember(store);
      const assignment = store.cleanupAssignments.find(
        (a) => a.user_id === me.user_id && zoneEvent(a.cleanup_zone_id) === eventId,
      );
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

    async listCleanupProgress(eventId) {
      await delay();
      requireMockMember(store);
      const zones = store.cleanupZones
        .filter((c) => c.event_id === eventId)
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
