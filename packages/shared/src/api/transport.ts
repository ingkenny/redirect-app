import type { SupabaseClient } from '@supabase/supabase-js';
import type { ShuttleDeparture, ShuttleLine, Unsubscribe } from '../types/domain';
import { delay, emit, listen, mockStore, type MockStore } from '../mocks/store';
import { departurePatch, departureUpdateSchema, type DepartureUpdate } from '../schemas/transport';
import { toApiError } from './errors';
import { channelName, findOrThrow, parseInput, requireMockRole, requireWritten } from './helpers';

export interface TransportApi {
  /** Shuttle lines of the event (anyone). */
  listLines(eventId: string): Promise<ShuttleLine[]>;
  /** Every departure of the event's lines, by scheduled time (anyone). */
  listDepartures(eventId: string): Promise<ShuttleDeparture[]>;
  /** Organizer. See departureUpdateSchema for how delay_min and status go together. */
  updateDeparture(departureId: string, input: DepartureUpdate): Promise<ShuttleDeparture>;
  /** Delays and cancellations, live. In mock mode a random upcoming bus changes every ~60 s. */
  subscribeToDepartures(eventId: string, callback: (departure: ShuttleDeparture) => void): Unsubscribe;
}

const LINE_COLUMNS = 'id, event_id, name, color, stops';
const DEPARTURE_COLUMNS = 'id, line_id, stop_name, scheduled_at, delay_min, status';
const DRIFT_MS = 60 * 1000;
const DRIFT_DELAYS = [0, 0, 5, 10];

const toDeparture = (row: Record<string, unknown>): ShuttleDeparture => ({
  id: row.id as string,
  line_id: row.line_id as string,
  stop_name: row.stop_name as string,
  scheduled_at: row.scheduled_at as string,
  delay_min: row.delay_min as number,
  status: row.status as ShuttleDeparture['status'],
});

export function realTransport(client: SupabaseClient): TransportApi {
  return {
    async listLines(eventId) {
      const { data, error } = await client.from('shuttle_lines').select(LINE_COLUMNS).eq('event_id', eventId).order('name');
      if (error) throw toApiError(error, 'Could not load the shuttle lines');
      return (data ?? []) as ShuttleLine[];
    },

    async listDepartures(eventId) {
      const { data, error } = await client
        .from('shuttle_departures')
        .select(DEPARTURE_COLUMNS)
        .eq('event_id', eventId)
        .order('scheduled_at');
      if (error) throw toApiError(error, 'Could not load the shuttle times');
      return (data ?? []).map(toDeparture);
    },

    async updateDeparture(departureId, input) {
      const patch = departurePatch(parseInput(departureUpdateSchema, input));
      const { data, error } = await client
        .from('shuttle_departures')
        .update(patch)
        .eq('id', departureId)
        .select(DEPARTURE_COLUMNS);
      if (error) throw toApiError(error, 'Could not update the departure');
      return toDeparture(requireWritten(data, 'Departure'));
    },

    subscribeToDepartures(eventId, callback) {
      const channel = client
        .channel(channelName(`shuttle_departures:${eventId}`))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'shuttle_departures', filter: `event_id=eq.${eventId}` },
          (payload) => {
            if (payload.eventType !== 'DELETE') callback(toDeparture(payload.new as Record<string, unknown>));
          },
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockTransport(store: MockStore = mockStore): TransportApi {
  const lineIds = (eventId: string) => new Set(store.shuttleLines.filter((l) => l.event_id === eventId).map((l) => l.id));

  function save(departure: ShuttleDeparture): ShuttleDeparture {
    store.departures = store.departures.map((d) => (d.id === departure.id ? departure : d));
    emit(store, 'departures', departure);
    return departure;
  }

  /** Every ~60 s one upcoming bus gets a new delay (often back on time). */
  function startDrift(): () => void {
    const timer = setInterval(() => {
      const now = Date.now();
      const upcoming = store.departures.filter((d) => d.status !== 'cancelled' && Date.parse(d.scheduled_at) > now);
      const pick = upcoming[Math.floor(Math.random() * upcoming.length)];
      if (!pick) return;
      const delay_min = DRIFT_DELAYS[Math.floor(Math.random() * DRIFT_DELAYS.length)]!;
      save({ ...pick, ...departurePatch({ delay_min }) });
    }, DRIFT_MS);
    return () => clearInterval(timer);
  }

  return {
    async listLines(eventId) {
      await delay();
      return store.shuttleLines.filter((l) => l.event_id === eventId).sort((a, b) => a.name.localeCompare(b.name));
    },

    async listDepartures(eventId) {
      await delay();
      const ids = lineIds(eventId);
      return store.departures
        .filter((d) => ids.has(d.line_id))
        .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    },

    async updateDeparture(departureId, input) {
      await delay();
      requireMockRole(store, ['organizer']);
      const patch = departurePatch(parseInput(departureUpdateSchema, input));
      const current = findOrThrow(store.departures, (d) => d.id === departureId, 'Departure');
      return save({ ...current, ...patch });
    },

    subscribeToDepartures(eventId, callback) {
      return listen(
        store,
        'departures',
        (d) => {
          if (lineIds(eventId).has(d.line_id)) callback(d);
        },
        startDrift,
      );
    },
  };
}
