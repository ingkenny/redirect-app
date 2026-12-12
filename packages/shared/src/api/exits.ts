import type { ExitWithStatus, GateStatus, Point, RankedExit, Unsubscribe } from '../types/domain';
import type { QueueLevel } from '../types/enums';
import { MOCK_WAIT_BY_LEVEL } from '../mocks/exits';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { gateStatusInputSchema, type GateStatusInput } from '../schemas/gate';
import { rankExits } from '../utils/exits';
import { isNow } from '../utils/time';
import { RedirectApiError } from './errors';
import { findOrThrow, parseInput, requireMockMember } from './helpers';

export interface ExitsApi {
  /** Every exit gate (poi kind 'exit') with its live status. */
  listExits(eventId: string): Promise<ExitWithStatus[]>;
  /** Staff whose current post is this exit, and organizers. Send only what changed. */
  updateGateStatus(poiId: string, patch: GateStatusInput): Promise<GateStatus>;
  /** Exits ranked best first (wait + walking time) from a poi or a point on the map; closed gates last. */
  recommendExit(eventId: string, from: { poiId: string } | Point): Promise<RankedExit[]>;
  /** Gate status changes, live. In mock mode the queues drift every ~45 s. */
  subscribeToExits(eventId: string, callback: (gate: GateStatus) => void): Unsubscribe;
}

const DRIFT_INTERVAL_MS = 45 * 1000;
/** A gate updated by a person in the last 5 minutes is left alone by the drift. */
const MANUAL_HOLD_MS = 5 * 60 * 1000;
const LEVELS: QueueLevel[] = ['low', 'medium', 'high'];

export function mockExits(store: MockStore = mockStore): ExitsApi {
  function exitsOf(eventId: string): ExitWithStatus[] {
    return store.pois
      .filter((p) => p.event_id === eventId && p.kind === 'exit')
      .flatMap((poi) => {
        const gate = store.gateStatuses.find((g) => g.poi_id === poi.id);
        return gate ? [{ poi, gate }] : [];
      });
  }

  function saveGate(gate: GateStatus) {
    store.gateStatuses = store.gateStatuses.map((g) => (g.poi_id === gate.poi_id ? gate : g));
    emit(store, 'exits', gate);
  }

  function startDrift(): () => void {
    const timer = setInterval(() => {
      const now = Date.now();
      const candidates = store.gateStatuses.filter(
        (g) => g.is_open && (g.updated_by === null || now - new Date(g.updated_at).getTime() > MANUAL_HOLD_MS),
      );
      const gate = candidates[Math.floor(Math.random() * candidates.length)];
      if (!gate) return;
      const index = LEVELS.indexOf(gate.queue_level);
      const step = index === 0 ? 1 : index === 2 ? -1 : Math.random() < 0.5 ? -1 : 1;
      const queue_level = LEVELS[index + step]!;
      const jitter = Math.round(Math.random() * 4) - 2;
      saveGate({ ...gate, queue_level, wait_min: Math.max(0, MOCK_WAIT_BY_LEVEL[queue_level] + jitter), updated_by: null, updated_at: nowIso() });
    }, DRIFT_INTERVAL_MS);
    return () => clearInterval(timer);
  }

  return {
    async listExits(eventId) {
      await delay();
      return exitsOf(eventId);
    },

    async updateGateStatus(poiId, patch) {
      await delay();
      const me = requireMockMember(store);
      if (me.role !== 'organizer') {
        const now = Date.now();
        const postedHere = store.shifts.some(
          (s) =>
            s.post_poi_id === poiId &&
            isNow(s, now) &&
            store.assignments.some((a) => a.shift_id === s.id && a.user_id === me.user_id),
        );
        if (!postedHere) throw new RedirectApiError('Only the staff at this exit can update it.', 'forbidden');
      }
      const data = parseInput(gateStatusInputSchema, patch);
      const gate = findOrThrow(store.gateStatuses, (g) => g.poi_id === poiId, 'Exit');
      const updated: GateStatus = {
        ...gate,
        ...(data.is_open !== undefined && { is_open: data.is_open }),
        ...(data.queue_level !== undefined && { queue_level: data.queue_level }),
        ...(data.wait_min !== undefined && { wait_min: data.wait_min }),
        updated_by: me.user_id,
        updated_at: nowIso(),
      };
      saveGate(updated);
      return updated;
    },

    async recommendExit(eventId, from) {
      await delay();
      const point = 'poiId' in from ? findOrThrow(store.pois, (p) => p.id === from.poiId, 'Starting point') : from;
      return rankExits(exitsOf(eventId), point);
    },

    subscribeToExits(eventId, callback) {
      return listen(
        store,
        'exits',
        (gate) => {
          if (store.pois.some((p) => p.id === gate.poi_id && p.event_id === eventId)) callback(gate);
        },
        startDrift,
      );
    },
  };
}
