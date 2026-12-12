import type { ShuttleDeparture, ShuttleLine } from '../types/domain';
import { EVENT_ID, SHUTTLE_LINE_IDS, departureId } from './ids';

const MIN = 60 * 1000;
export const FESTIVAL_STOP = 'Festival Shuttle Stop';

export const mockShuttleLines: ShuttleLine[] = [
  { id: SHUTTLE_LINE_IDS.costinesti, event_id: EVENT_ID, name: 'Gara Costinești', color: '#1EC8FF', stops: [FESTIVAL_STOP, 'Gara Costinești'] },
  { id: SHUTTLE_LINE_IDS.constanta, event_id: EVENT_ID, name: 'Constanța', color: '#FF8A3D', stops: [FESTIVAL_STOP, 'Costinești Centru', 'Constanța Gară'] },
  { id: SHUTTLE_LINE_IDS.olimp, event_id: EVENT_ID, name: 'Olimp', color: '#2EF59A', stops: [FESTIVAL_STOP, 'Mangalia', 'Olimp'] },
];

/** Minutes between buses per line. */
const EVERY_MIN: Record<string, number> = {
  [SHUTTLE_LINE_IDS.costinesti]: 15,
  [SHUTTLE_LINE_IDS.constanta]: 20,
  [SHUTTLE_LINE_IDS.olimp]: 18,
};

/**
 * From 20 min ago to 2.5 h ahead, both ways: from the festival and from the last stop
 * (half an interval later). The next Constanța bus from the festival is 10 min late.
 */
export function buildMockDepartures(now: number): ShuttleDeparture[] {
  const departures: ShuttleDeparture[] = [];
  let n = 0;
  for (const line of mockShuttleLines) {
    const every = EVERY_MIN[line.id]!;
    for (let t = -20; t <= 150; t += every) {
      for (const [stop, offset] of [[line.stops[0]!, 0], [line.stops[line.stops.length - 1]!, every / 2]] as const) {
        departures.push({
          id: departureId(++n),
          line_id: line.id,
          stop_name: stop,
          scheduled_at: new Date(now + (t + offset) * MIN).toISOString(),
          delay_min: 0,
          status: 'on_time',
        });
      }
    }
  }
  const late = departures
    .filter((d) => d.line_id === SHUTTLE_LINE_IDS.constanta && d.stop_name === FESTIVAL_STOP && Date.parse(d.scheduled_at) > now)
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))[0];
  if (late) Object.assign(late, { delay_min: 10, status: 'delayed' });
  return departures.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
}
