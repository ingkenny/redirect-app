import type { Artist, Performance } from '../types/domain';
import { EVENT_ID, POI_IDS, artistId, performanceId } from './ids';

const event_id = EVENT_ID;
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// Official links, mostly from Wikidata (P1902 Spotify id, P2397 YouTube channel). null = not found.
const SPOTIFY = 'https://open.spotify.com/artist/';
const YT = 'https://www.youtube.com/';
const LINKS: Record<number, [spotifyId: string, youtubePath: string | null]> = {
  1: ['4Gso3d4CscCijv0lmajZWs', 'channel/UCgT01FILdWB9BsXBXKjpQ7A'],
  2: ['1RyvyyTE3xzB2ZywiAwp0i', 'channel/UCSDvKdIQOwTfcyOimSi9oYA'],
  3: ['699OTQXzgjhIYAHMy9RyPD', 'channel/UC652oRUvX1onwrrZ8ADJRPw'],
  4: ['0VRj0yCOv2FXJNP47XQnx5', 'channel/UCU_xT0uVi5cku7cg9hDgkMA'],
  5: ['3SozjO3Lat463tQICI9LcE', 'channel/UC8HOgNWipVorrlBH8oN2R-A'],
  6: ['3qiHUAX7zY4Qnjx8TNUzVx', 'channel/UCV4UK9LNNLViFP4qZA_Wmfw'],
  7: ['2rhFzFmezpnW82MNqEKVry', 'channel/UCdARoxad2UaIQPDy6fbz4Nw'],
  8: ['3DHtfeD4PsmR9YGhCP4VF7', '@Nemzzz'],
  9: ['2RDOrhPqAM4jzTRCEb19qX', 'channel/UCDwRsna1wodg4u-pcFYFtWw'],
  10: ['5A7T1LAGJg5NXySBoIKUmF', null],
  11: ['6N2Q9haXoRiIiSQTRv9MSb', '@HomixideGangVEVO'],
  12: ['33CSqdyro89aOFiZb5fU5U', '@AlbertNbn'],
  13: ['1V4elwsLx3Lz43ma61eySA', 'channel/UCFOWeeFanOlsfwro3hq-SIw'],
  14: ['4RAbHb0oHO62If4S7h18L0', '@bugmafia'],
  15: ['0GoJXmDr5UBG8ValCZe4om', 'channel/UCXEsaxE4BOzgDKa2kG48koA'],
  16: ['20SBqzpuFoymhieHTNHUgl', 'channel/UCLV9oJFU9W_OX6pYsDlSwCA'],
  17: ['6dKPNkSEQOrRRvZz63Y47F', 'channel/UCUTU-EtF2jkIILm6e2TYhZQ'],
  18: ['3ZxemCGQmRuqoBPhQP5Gut', '@satrabenz2014'],
  19: ['357du2352LkLWerYcY49WY', 'channel/UCYFKood3gc07PZalk4UAyAg'],
};

// Artists from the Beach, Please! 2026 posters; short bios written by the team. No photos.
const artist = (n: number, name: string, genre: string, bio: string): Artist => {
  const [spotifyId, youtubePath] = LINKS[n] ?? [null, null];
  return {
    id: artistId(n),
    event_id,
    name,
    genre,
    image_url: null,
    bio,
    spotify_url: spotifyId ? SPOTIFY + spotifyId : null,
    youtube_url: youtubePath ? YT + youtubePath : null,
  };
};

export const mockArtists: Artist[] = [
  // Headliners
  artist(1, 'Don Toliver', 'Melodic rap', 'Houston singer and rapper with dreamy, psychedelic hooks. Back in Costinești for the second time.'),
  artist(2, 'Future', 'Trap', 'Atlanta trap pioneer with one of the deepest catalogs in modern hip-hop.'),
  artist(3, 'Playboi Carti', 'Rage', 'Atlanta rapper behind the rage sound. Expect a dark stage and a nonstop mosh pit.'),
  artist(4, 'Quavo', 'Trap', 'Atlanta rapper and Migos co-founder, the voice behind a decade of triplet-flow hits.'),
  artist(5, 'Tyla', 'Amapiano pop', 'South African singer who took amapiano pop around the world. Bring your dancing shoes.'),
  artist(6, 'Yeat', 'Rage', 'Distorted bells, huge 808s and a cult following. His third Beach, Please! in a row.'),
  // International
  artist(7, 'Ski Mask the Slump God', 'Hip-hop', 'Florida rapper with rapid-fire flows and cartoon-level energy.'),
  artist(8, 'Nemzzz', 'UK rap', 'Manchester rapper with a laid-back flow and melodic beats.'),
  artist(9, 'Sheck Wes', 'Hip-hop', 'Harlem rapper behind the stadium chant everyone knows the words to.'),
  artist(10, 'Che', 'Rage', 'Young underground rage rapper with fast, distorted beats.'),
  artist(11, 'Homixide Gang', 'Rage', 'Atlanta duo with raw, high-energy punk-rap shows.'),
  // Romanian
  artist(12, 'Albert NBN', 'Rap', 'Romanian rapper with sharp storytelling and a loyal crowd that knows every line.'),
  artist(13, 'Alex Velea', 'Urban pop', 'Romanian singer and producer with years of radio hits. A sunset singalong.'),
  artist(14, 'B.U.G. Mafia', 'Hip-hop', 'The Bucharest group that built Romanian rap in the 90s. A history lesson you can jump to.'),
  artist(15, 'Ian', 'Trap', 'One of the leading voices of Romanian trap\'s new generation.'),
  artist(16, 'Killa Fonic', 'Melodic trap', 'Romanian rapper known for melodic trap and big festival singalongs.'),
  artist(17, 'Oscar', 'Trap', 'Romanian rapper with fast flows and heavy, club-ready beats.'),
  artist(18, 'Satra B.E.N.Z.', 'Trap', 'Romanian rapper with dark, hard-hitting trap and a wild live show.'),
  artist(19, 'Deliric', 'Rap', 'Romanian rap veteran with clever lyrics and a crowd that raps along.'),
];

/**
 * Night one is happening now (some sets done, two live, Tyla delayed 15 min);
 * night two starts ~21 h from now. Status is recomputed from the clock.
 * Performance ids 1, 2, 4, 6, 7 are used by the night-one moments and recap.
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
    perf(1, 12, POI_IDS.stageMain, -3 * HOUR, -2 * HOUR), // Albert NBN
    perf(2, 1, POI_IDS.stageMain, -50 * MIN, 20 * MIN), // Don Toliver, live
    perf(3, 2, POI_IDS.stageMain, 45 * MIN, 2 * HOUR), // Future
    perf(4, 13, POI_IDS.stageSunrise, -2 * HOUR, -1 * HOUR), // Alex Velea
    perf(5, 5, POI_IDS.stageSunrise, 10 * MIN, 70 * MIN, 15), // Tyla, delayed
    perf(6, 15, POI_IDS.stagePalm, -90 * MIN, -30 * MIN), // Ian
    perf(7, 7, POI_IDS.stagePalm, -15 * MIN, 45 * MIN), // Ski Mask the Slump God, live
    perf(18, 16, POI_IDS.stagePalm, 1 * HOUR, 2 * HOUR), // Killa Fonic
    perf(15, 11, POI_IDS.stageDome, 1 * HOUR, 2 * HOUR), // Homixide Gang
    perf(16, 10, POI_IDS.stageDome, 2.25 * HOUR, 3.5 * HOUR), // Che
    // Night two
    perf(8, 14, POI_IDS.stageMain, night2 - 3 * HOUR, night2 - 2 * HOUR), // B.U.G. Mafia
    perf(9, 4, POI_IDS.stageMain, night2 - 90 * MIN, night2 - 15 * MIN), // Quavo
    perf(10, 3, POI_IDS.stageMain, night2 + 15 * MIN, night2 + 90 * MIN), // Playboi Carti
    perf(11, 19, POI_IDS.stageSunrise, night2 - 2 * HOUR, night2 - 1 * HOUR), // Deliric
    perf(12, 6, POI_IDS.stageSunrise, night2 - 30 * MIN, night2 + 45 * MIN), // Yeat
    perf(13, 17, POI_IDS.stagePalm, night2 - 105 * MIN, night2 - 45 * MIN), // Oscar
    perf(14, 9, POI_IDS.stagePalm, night2 - 15 * MIN, night2 + 60 * MIN), // Sheck Wes
    perf(19, 18, POI_IDS.stageDome, night2 - 1 * HOUR, night2 + 30 * MIN), // Satra B.E.N.Z.
    perf(17, 8, POI_IDS.stageDome, night2 + 1 * HOUR, night2 + 2.5 * HOUR), // Nemzzz
  ];
}
