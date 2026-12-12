import type { Moment, Recap } from '../types/domain';
import { dayKey } from '../utils/time';
import { EVENT_ID, USER_IDS, momentId, performanceId, recapId } from './ids';

const MIN = 60 * 1000;

/** 8 moments from night one (portrait placeholder photos), 6 of them highlights. */
export function buildMockMoments(now: number): Moment[] {
  const m = (n: number, perfN: number | null, caption: string, ago: number, is_highlight: boolean): Moment => ({
    id: momentId(n),
    event_id: EVENT_ID,
    performance_id: perfN === null ? null : performanceId(perfN),
    photo_path: `echo-fields-2026/night-1/moment-${n}.jpg`,
    photo_url: `https://picsum.photos/seed/echo-moment-${n}/1080/1920`,
    caption,
    taken_at: new Date(now - ago * MIN).toISOString(),
    is_highlight,
    sort: n,
    uploaded_by: USER_IDS.organizer,
  });
  return [
    m(1, null, 'Gates open, first people on the beach', 330, true),
    m(2, 1, 'Albert NBN opening the Main Stage', 170, true),
    m(3, 4, 'Alex Velea at sunset', 100, true),
    m(4, null, 'Queue at the Surf Simulator', 95, false),
    m(5, 6, 'Ian under the palms', 60, true),
    m(6, 2, 'Phone lights up for Don Toliver', 20, true),
    m(7, null, 'Food Court at peak time', 40, false),
    m(8, 7, 'Mosh pit for Ski Mask the Slump God', 5, true),
  ];
}

const SLIDE_CAPTIONS: Record<number, string> = {
  1: 'The gates open and the beach fills up in minutes.',
  2: 'Albert NBN opens the Main Stage and the whole field raps along.',
  3: 'Alex Velea turns the sunset into one big singalong.',
  5: 'Ian warms up the Palm Garden.',
  6: 'Thousands of phone lights for Don Toliver.',
  8: 'Ski Mask the Slump God turns the Palm Garden into a mosh pit.',
};

export function buildMockRecaps(now: number): Recap[] {
  return [
    {
      id: recapId(1),
      event_id: EVENT_ID,
      day: dayKey(new Date(now).toISOString()),
      title: 'Night One: Lights Over the Water',
      slides: Object.entries(SLIDE_CAPTIONS).map(([n, ai_caption]) => ({ moment_id: momentId(Number(n)), ai_caption })),
      status: 'published',
      published_at: new Date(now - 30 * MIN).toISOString(),
    },
  ];
}
