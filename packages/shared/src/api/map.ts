import type { SupabaseClient } from '@supabase/supabase-js';
import type { Poi, Zone } from '../types/domain';
import { newMockId } from '../mocks/ids';
import { currentMembership, delay, mockStore, type MockStore } from '../mocks/store';
import { poiInputSchema, type PoiInput } from '../schemas/poi';
import { zoneInputSchema, type ZoneInput } from '../schemas/zone';
import { toApiError } from './errors';
import { parseInput, requireMockRole, requireWritten } from './helpers';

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
}

const POI_COLUMNS = 'id, event_id, name, kind, description, x, y, zone_id, is_public';
const ZONE_COLUMNS = 'id, event_id, name, kind, polygon, color, area_weight';

// numeric columns can come back as strings; the contract promises numbers.
function toPoi(row: Record<string, unknown>): Poi {
  return { ...(row as unknown as Poi), x: Number(row.x), y: Number(row.y) };
}
function toZone(row: Record<string, unknown>): Zone {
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
  };
}

export function mockMap(store: MockStore = mockStore): MapApi {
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
    },
  };
}
