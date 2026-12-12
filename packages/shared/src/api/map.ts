import type { Poi, Zone } from '../types/domain';
import { newMockId } from '../mocks/ids';
import { currentMembership, delay, mockStore, type MockStore } from '../mocks/store';
import { poiInputSchema, type PoiInput } from '../schemas/poi';
import { zoneInputSchema, type ZoneInput } from '../schemas/zone';
import { parseInput, requireMockRole } from './helpers';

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
