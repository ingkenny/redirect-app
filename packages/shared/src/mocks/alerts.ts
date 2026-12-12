import type { Alert } from '../types/domain';
import { EVENT_ID, TEAM_IDS, USER_IDS, alertId } from './ids';

const MIN = 60 * 1000;

export function buildMockAlerts(now: number): Alert[] {
  const a = (n: number, title: string, body: string, priority: Alert['priority'], audience: Alert['audience'], ago: number): Alert => ({
    id: alertId(n),
    event_id: EVENT_ID,
    author_id: USER_IDS.organizer,
    title,
    body,
    priority,
    audience,
    created_at: new Date(now - ago).toISOString(),
  });
  return [
    a(1, 'Free water refills', 'Bring your bottle to any Water Refill point, it is free all night.', 'info', { is_public: true }, 3 * 60 * MIN),
    a(2, 'Radio check', 'Radio check at the top of every hour on channel 1.', 'info', {}, 90 * MIN),
    a(3, 'Sunrise Stage starts 15 min late', 'Luna Park Collective is on 15 minutes later than planned.', 'warning', { is_public: true }, 20 * MIN),
    a(4, 'North Entrance queue over 20 min', 'Open lane 3 and send one person to point people to the South Entrance.', 'warning', { team_ids: [TEAM_IDS.entrance] }, 10 * MIN),
  ];
}

/** Alerts that subscribeToAlerts emits every 60 s in mock mode, in a loop. */
export const mockAlertFeed: Pick<Alert, 'title' | 'body' | 'priority' | 'audience'>[] = [
  { title: 'Late night at Driftwood Dome', body: 'Club sets in the dome start soon, next to the camping.', priority: 'info', audience: { is_public: true } },
  { title: 'Water point running low', body: 'Info & Water: refill the beach water point.', priority: 'warning', audience: { team_ids: [TEAM_IDS.infoWater] } },
  { title: 'Wind picking up', body: 'Secure loose banners near the beach.', priority: 'warning', audience: {} },
  { title: 'Silent Disco is open', body: 'Wavecraft Silent Disco in Brand Alley is now open.', priority: 'info', audience: { is_public: true } },
];
