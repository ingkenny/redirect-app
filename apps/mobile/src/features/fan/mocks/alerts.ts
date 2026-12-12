// TEMP: extra public alerts for the demo, on top of the shared mock api (packages/shared/src/mocks/alerts.ts
// has only 2 public alerts and its feed is mostly crew-only). Delete this file once the real backend is on.
import { EVENT_ID, type Alert } from '@redirect/shared';

const MIN = 60 * 1000;

type Template = Pick<Alert, 'title' | 'body' | 'priority'>;

const a = (id: string, t: Template, agoMs: number, now: number): Alert => ({
  ...t,
  id,
  event_id: EVENT_ID,
  author_id: null,
  audience: { is_public: true },
  created_at: new Date(now - agoMs).toISOString(),
});

export function buildFanMockAlerts(now: number): Alert[] {
  return [
    a('fan-alert-weather', { title: 'Wind picking up on the beach', body: 'Gusts up to 50 km/h after midnight. Keep your tent pegged and grab a layer.', priority: 'warning' }, 45 * MIN, now),
    a('fan-alert-schedule', { title: 'Schedule change: Palm Stage', body: 'Sora moves to 23:15 on Palm Stage. Check your schedule.', priority: 'info' }, 75 * MIN, now),
  ];
}

/** Public alerts emitted every 45 s in a loop, so the live feed is visible in the demo. */
export const fanAlertFeed: Template[] = [
  { title: 'Main Stage running 10 min late', body: 'Static Bloom starts 10 minutes later than planned.', priority: 'warning' },
  { title: 'Sunrise swim is closed', body: 'Red flag on the beach: no swimming after dark. Lifeguards are on duty.', priority: 'critical' },
  { title: 'Free water refills', body: 'Water points by the beach and in the camping are open all night.', priority: 'info' },
  { title: 'Last shuttles at 05:30', body: 'Night shuttles to Constanta leave from the Shuttle stop every 20 minutes.', priority: 'info' },
];

export const FAN_FEED_INTERVAL_MS = 45 * 1000;

/** Demo panel (mock mode): lets the demo controls push a public alert through usePublicAlerts' own path. */
type DemoAlertListener = (alert: Alert) => void;
const demoAlertListeners = new Set<DemoAlertListener>();
export const subscribeDemoAlerts = (l: DemoAlertListener) => (demoAlertListeners.add(l), () => void demoAlertListeners.delete(l));
export const emitDemoAlert = (alert: Alert) => demoAlertListeners.forEach((l) => l(alert));
