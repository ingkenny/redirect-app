import type { SupabaseClient } from '@supabase/supabase-js';
import type { Event, Unsubscribe } from '../types/domain';
import type { EventPhase } from '../types/enums';
import { MOCK_VENUE_MAP_URL } from '../mocks/event';
import { delay, listen, mockStore, type MockStore } from '../mocks/store';
import { RedirectApiError, toApiError } from './errors';
import { channelName } from './helpers';

export interface EventsApi {
  getEvent(slug: string): Promise<Event>;
  /** Public URL of the venue map image, or null if none was uploaded. */
  getVenueMapUrl(event: Event): Promise<string | null>;
  /** Calls back with the new phase whenever the organizer changes it. */
  subscribeToPhase(eventId: string, callback: (phase: EventPhase) => void): Unsubscribe;
}

const EVENT_COLUMNS = 'id, slug, name, starts_at, ends_at, venue_map_path, timezone, phase';
const VENUE_MAPS_BUCKET = 'venue-maps';

export function realEvents(client: SupabaseClient): EventsApi {
  return {
    async getEvent(slug) {
      const { data, error } = await client.from('events').select(EVENT_COLUMNS).eq('slug', slug).maybeSingle();
      if (error) throw toApiError(error, 'Could not load the event');
      if (!data) throw new RedirectApiError('Event not found.', 'not_found');
      return data as Event;
    },

    async getVenueMapUrl(event) {
      if (!event.venue_map_path) return null;
      // Seed placeholders are full URLs, not storage paths.
      if (/^https?:\/\//.test(event.venue_map_path)) return event.venue_map_path;
      return client.storage.from(VENUE_MAPS_BUCKET).getPublicUrl(event.venue_map_path).data.publicUrl;
    },

    subscribeToPhase(eventId, callback) {
      const channel = client
        .channel(channelName(`events:${eventId}:phase`))
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'events', filter: `id=eq.${eventId}` },
          (payload) => {
            const phase = (payload.new as Partial<Event>).phase;
            if (phase) callback(phase);
          },
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockEvents(store: MockStore = mockStore): EventsApi {
  return {
    async getEvent(slug) {
      await delay();
      if (slug !== store.event.slug) throw new RedirectApiError('Event not found.', 'not_found');
      return { ...store.event };
    },

    async getVenueMapUrl(event) {
      return event.venue_map_path ? MOCK_VENUE_MAP_URL : null;
    },

    subscribeToPhase(eventId, callback) {
      return listen(store, 'phase', (phase: EventPhase) => {
        if (eventId === store.event.id) callback(phase);
      });
    },
  };
}
