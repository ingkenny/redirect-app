import type { SupabaseClient } from '@supabase/supabase-js';
import type { Poi, Unsubscribe, Zone, ZoneCrowd } from '../types/domain';
import type { QueueLevel } from '../types/enums';
import { newMockId } from '../mocks/ids';
import { currentMembership, delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { poiInputSchema, type PoiInput } from '../schemas/poi';
import { zoneCrowdInputSchema, zoneInputSchema, type ZoneCrowdInput, type ZoneInput } from '../schemas/zone';
import { RedirectApiError, toApiError } from './errors';
import { channelName, parseInput, requireMockRole, requireWritten } from './helpers';

export interface MapApi {
  /** Crew see every poi (posts too); festival-goers and `publicOnly` get public ones only. */
  listPois(eventId: string, options?: { publicOnly?: boolean }): Promise<Poi[]>;
  listZones(eventId: string): Promise<Zone[]>;
  /** Organizer. Without `id` creates a poi, with `id` updates it. */
  upsertPoi(input: PoiInput): Promise<Poi>;
  deletePoi(poiId: string): Promise<void>;
  /** Organizer. Without `id` creates a zone, with `id` updates it. */
  upsertZone(input: ZoneInput): Promise<Zone>;
  deleteZone(zoneId: string): Promise<void>;
  /** How crowded each zone is (anyone). Zones nobody rated yet are missing. */
  listZoneCrowd(eventId: string): Promise<ZoneCrowd[]>;
  /** Organizer or lead. */
  updateZoneCrowd(zoneId: string, input: ZoneCrowdInput): Promise<ZoneCrowd>;
  /** Crowd changes, live. In mock mode one zone changes every ~30 s. */
  subscribeToZoneCrowd(eventId: string, callback: (crowd: ZoneCrowd) => void): Unsubscribe;
}

const CROWD_DRIFT_MS = 30 * 1000;
const CROWD_LEVELS: QueueLevel[] = ['low', 'medium', 'high'];

export const POI_COLUMNS = 'id, event_id, name, kind, description, x, y, zone_id, is_public';
export const ZONE_COLUMNS = 'id, event_id, name, kind, polygon, color, area_weight';
const CROWD_COLUMNS = 'zone_id, level, updated_at';

// numeric columns can come back as strings; the contract promises numbers.
export function toPoi(row: Record<string, unknown>): Poi {
  return { ...(row as unknown as Poi), x: Number(row.x), y: Number(row.y) };
}
export function toZone(row: Record<string, unknown>): Zone {
  return { ...(row as unknown as Zone), area_weight: Number(row.area_weight) };
}

export function realMap(client: SupabaseClient): MapApi {
  return {
    // RLS already hides posts from non-crew; publicOnly narrows it further for crew.
    async listPois(eventId, options) {
      let query = client.from('pois').select(POI_COLUMNS).eq('event_id', eventId);
      if (options?.publicOnly) query = query.eq('is_public', true);
      const { data, error } = await query.order('name');
      if (error) throw toApiError(error, 'Could not load the map points');
      return (data ?? []).map(toPoi);
    },

    async listZones(eventId) {
      const { data, error } = await client.from('zones').select(ZONE_COLUMNS).eq('event_id', eventId).order('name');
      if (error) throw toApiError(error, 'Could not load the zones');
      return (data ?? []).map(toZone);
    },

    async upsertPoi(input) {
      const { id, ...fields } = parseInput(poiInputSchema, input);
      const row = { ...fields, description: fields.description ?? null, zone_id: fields.zone_id ?? null };
      const query = id
        ? client.from('pois').update(row).eq('id', id)
        : client.from('pois').insert(row);
      const { data, error } = await query.select(POI_COLUMNS);
      if (error) throw toApiError(error, 'Could not save the point');
      return toPoi(requireWritten(data, 'Point'));
    },

    async deletePoi(poiId) {
      const { data, error } = await client.from('pois').delete().eq('id', poiId).select('id');
      if (error) throw toApiError(error, 'Could not delete the point');
      requireWritten(data, 'Point');
    },

    async upsertZone(input) {
      const { id, ...row } = parseInput(zoneInputSchema, input);
      const query = id
        ? client.from('zones').update(row).eq('id', id)
        : client.from('zones').insert(row);
      const { data, error } = await query.select(ZONE_COLUMNS);
      if (error) throw toApiError(error, 'Could not save the zone');
      return toZone(requireWritten(data, 'Zone'));
    },

    // Points in the zone keep existing; the foreign key sets their zone_id to null.
    async deleteZone(zoneId) {
      const { data, error } = await client.from('zones').delete().eq('id', zoneId).select('id');
      if (error) throw toApiError(error, 'Could not delete the zone');
      requireWritten(data, 'Zone');
    },

    async listZoneCrowd(eventId) {
      const { data, error } = await client.from('zone_crowd').select(CROWD_COLUMNS).eq('event_id', eventId);
      if (error) throw toApiError(error, 'Could not load how busy the zones are');
      return (data ?? []) as ZoneCrowd[];
    },

    // One row per zone: insert the first time, update after. event_id and updated_at are set by the database.
    async updateZoneCrowd(zoneId, input) {
      const { level } = parseInput(zoneCrowdInputSchema, input);
      const { data, error } = await client
        .from('zone_crowd')
        .upsert({ zone_id: zoneId, level }, { onConflict: 'zone_id' })
        .select(CROWD_COLUMNS);
      // An unknown zone has no event, so RLS rejects it as forbidden.
      if (error) throw toApiError(error, 'Could not update the zone');
      return requireWritten(data as ZoneCrowd[] | null, 'Zone');
    },

    subscribeToZoneCrowd(eventId, callback) {
      const channel = client
        .channel(channelName(`zone_crowd:${eventId}`))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'zone_crowd', filter: `event_id=eq.${eventId}` },
          (payload) => {
            if (payload.eventType === 'DELETE') return;
            const row = payload.new as ZoneCrowd;
            callback({ zone_id: row.zone_id, level: row.level, updated_at: row.updated_at });
          },
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockMap(store: MockStore = mockStore): MapApi {
  function setCrowd(zoneId: string, level: QueueLevel): ZoneCrowd {
    const crowd: ZoneCrowd = { zone_id: zoneId, level, updated_at: nowIso() };
    store.zoneCrowd = [...store.zoneCrowd.filter((c) => c.zone_id !== zoneId), crowd];
    emit(store, 'zoneCrowd', crowd);
    return crowd;
  }

  /** Every ~30 s one random zone moves one level up or down. */
  function startCrowdDrift(): () => void {
    const timer = setInterval(() => {
      const current = store.zoneCrowd[Math.floor(Math.random() * store.zoneCrowd.length)];
      if (!current) return;
      const i = CROWD_LEVELS.indexOf(current.level);
      const next = i === 0 ? 1 : i === CROWD_LEVELS.length - 1 ? i - 1 : Math.random() < 0.5 ? i - 1 : i + 1;
      setCrowd(current.zone_id, CROWD_LEVELS[next]!);
    }, CROWD_DRIFT_MS);
    return () => clearInterval(timer);
  }

  return {
    async listPois(eventId, options) {
      await delay();
      const crew = currentMembership(store) !== null;
      const publicOnly = options?.publicOnly || !crew;
      return store.pois.filter((p) => p.event_id === eventId && (!publicOnly || p.is_public));
    },

    async listZones(eventId) {
      await delay();
      return store.zones.filter((z) => z.event_id === eventId);
    },

    async upsertPoi(input) {
      await delay();
      requireMockRole(store, ['organizer']);
      const data = parseInput(poiInputSchema, input);
      const poi: Poi = {
        id: data.id ?? newMockId(),
        event_id: data.event_id,
        name: data.name,
        kind: data.kind,
        description: data.description ?? null,
        x: data.x,
        y: data.y,
        zone_id: data.zone_id ?? null,
        is_public: data.is_public,
      };
      store.pois = data.id ? store.pois.map((p) => (p.id === poi.id ? poi : p)) : [...store.pois, poi];
      return poi;
    },

    async deletePoi(poiId) {
      await delay();
      requireMockRole(store, ['organizer']);
      store.pois = store.pois.filter((p) => p.id !== poiId);
    },

    async upsertZone(input) {
      await delay();
      requireMockRole(store, ['organizer']);
      const data = parseInput(zoneInputSchema, input);
      const zone: Zone = {
        id: data.id ?? newMockId(),
        event_id: data.event_id,
        name: data.name,
        kind: data.kind,
        polygon: data.polygon,
        color: data.color,
        area_weight: data.area_weight,
      };
      store.zones = data.id ? store.zones.map((z) => (z.id === zone.id ? zone : z)) : [...store.zones, zone];
      return zone;
    },

    async deleteZone(zoneId) {
      await delay();
      requireMockRole(store, ['organizer']);
      store.zones = store.zones.filter((z) => z.id !== zoneId);
      store.pois = store.pois.map((p) => (p.zone_id === zoneId ? { ...p, zone_id: null } : p));
      store.zoneCrowd = store.zoneCrowd.filter((c) => c.zone_id !== zoneId);
    },

    async listZoneCrowd(eventId) {
      await delay();
      const zoneIds = new Set(store.zones.filter((z) => z.event_id === eventId).map((z) => z.id));
      return store.zoneCrowd.filter((c) => zoneIds.has(c.zone_id));
    },

    async updateZoneCrowd(zoneId, input) {
      await delay();
      requireMockRole(store, ['organizer', 'lead']);
      const { level } = parseInput(zoneCrowdInputSchema, input);
      if (!store.zones.some((z) => z.id === zoneId)) throw new RedirectApiError('Zone not found.', 'not_found');
      return setCrowd(zoneId, level);
    },

    subscribeToZoneCrowd(eventId, callback) {
      return listen(
        store,
        'zoneCrowd',
        (crowd) => {
          if (store.zones.some((z) => z.id === crowd.zone_id && z.event_id === eventId)) callback(crowd);
        },
        startCrowdDrift,
      );
    },
  };
}
