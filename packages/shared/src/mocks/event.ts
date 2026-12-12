import type { Event } from '../types/domain';
import { DEMO_EVENT_SLUG, EVENT_ID } from './ids';

const HOUR = 60 * 60 * 1000;

/** Placeholder until the real venue map PNG is in the `venue-maps` bucket. */
export const MOCK_VENUE_MAP_URL = 'https://placehold.co/1600x1000/png?text=Echo+Fields+2026';

/** Built at call time so the festival is always "on" relative to now. */
export function buildMockEvent(now = Date.now()): Event {
  return {
    id: EVENT_ID,
    slug: DEMO_EVENT_SLUG,
    name: 'Echo Fields 2026',
    starts_at: new Date(now - 6 * HOUR).toISOString(),
    ends_at: new Date(now + 30 * HOUR).toISOString(),
    venue_map_path: 'echo-fields-2026/venue.png',
    timezone: 'Europe/Bucharest',
    phase: 'live',
  };
}
