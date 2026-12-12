import type { Artist, Performance } from '../types/domain';
import { EVENT_ID, POI_IDS, artistId, performanceId } from './ids';

const event_id = EVENT_ID;
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

const artist = (n: number, name: string, genre: string, bio: string): Artist => ({
  id: artistId(n),
  event_id,
  name,
  genre,
  image_url: `https://picsum.photos/seed/echo-artist-${n}/600/600`,
  bio,
});

export const mockArtists: Artist[] = [
  artist(1, 'Neon Tides', 'Synth pop', 'Glittery synth pop from Constanța.'),
  artist(2, 'Mara Vey', 'Indie', 'Soft vocals, loud guitars.'),
  artist(3, 'Static Bloom', 'Electronic', 'Live electronic set with modular synths.'),
  artist(4, 'Kairo', 'Afro house', 'Sunset grooves straight from the beach.'),
  artist(5, 'Luna Park Collective', 'Funk', 'A ten-piece funk band with a brass section.'),
  artist(6, 'DJ Ferro', 'Techno', 'Warm-up techno for the Palm Garden.'),
  artist(7, 'Velvet Echo', 'Dream pop', 'Reverb-heavy dream pop duo.'),
  artist(8, 'Bucharest Brass Club', 'Balkan brass', 'Brass, drums and a lot of dancing.'),
  artist(9, 'Polar Frames', 'Post-rock', 'Long songs, big crescendos.'),
  artist(10, 'Iris Moon', 'Pop', 'The headliner of night two.'),
  artist(11, 'Low Orbit', 'Drum & bass', 'Fast breaks by the sea.'),
  artist(12, 'Electric Linden', 'Electro swing', 'Swing meets house.'),
  artist(13, 'Sora', 'Ambient', 'A calm set under the palms.'),
  artist(14, 'The Night Owls', 'Rock', 'Classic rock covers until late.'),
  artist(15, 'Kora Lux', 'Disco', 'Mirror balls and nu-disco in the dome.'),
  artist(16, 'Nightjar', 'Minimal techno', 'Deep, hypnotic sets until sunrise.'),
  artist(17, 'Moss & Mirrors', 'Deep house', 'Warm deep house from Cluj.'),
];

/**
 * Night one is happening now (some sets done, two live, one delayed);
 * night two starts ~21 h from now. Status is recomputed from the clock in mock mode.
 */
export function buildMockPerformances(now: number): Performance[] {
  const perf = (n: number, artistN: number, stage: string, from: number, to: number, delay_min = 0): Performance => ({
    id: performanceId(n),
    event_id,
    artist_id: artistId(artistN),
    stage_poi_id: stage,
    starts_at: new Date(now + from).toISOString(),
    ends_at: new Date(now + to).toISOString(),
    status: delay_min ? 'delayed' : 'scheduled',
    delay_min,
  });
  const night2 = 24 * HOUR;
  return [
    // Night one
    perf(1, 1, POI_IDS.stageMain, -3 * HOUR, -2 * HOUR),
    perf(2, 2, POI_IDS.stageMain, -50 * MIN, 20 * MIN),
    perf(3, 3, POI_IDS.stageMain, 45 * MIN, 2 * HOUR),
    perf(4, 4, POI_IDS.stageSunrise, -2 * HOUR, -1 * HOUR),
    perf(5, 5, POI_IDS.stageSunrise, 10 * MIN, 70 * MIN, 15),
    perf(6, 6, POI_IDS.stagePalm, -90 * MIN, -30 * MIN),
    perf(7, 7, POI_IDS.stagePalm, -15 * MIN, 45 * MIN),
    perf(15, 15, POI_IDS.stageDome, 1 * HOUR, 2 * HOUR),
    perf(16, 16, POI_IDS.stageDome, 2.25 * HOUR, 3.5 * HOUR),
    // Night two
    perf(8, 8, POI_IDS.stageMain, night2 - 3 * HOUR, night2 - 2 * HOUR),
    perf(9, 9, POI_IDS.stageMain, night2 - 90 * MIN, night2 - 15 * MIN),
    perf(10, 10, POI_IDS.stageMain, night2 + 15 * MIN, night2 + 90 * MIN),
    perf(11, 11, POI_IDS.stageSunrise, night2 - 2 * HOUR, night2 - 1 * HOUR),
    perf(12, 12, POI_IDS.stageSunrise, night2 - 30 * MIN, night2 + 45 * MIN),
    perf(13, 13, POI_IDS.stagePalm, night2 - 105 * MIN, night2 - 45 * MIN),
    perf(14, 14, POI_IDS.stagePalm, night2 - 15 * MIN, night2 + 60 * MIN),
    perf(17, 17, POI_IDS.stageDome, night2 + 1 * HOUR, night2 + 2.5 * HOUR),
  ];
}
