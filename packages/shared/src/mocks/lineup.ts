import type { Artist, Performance } from '../types/domain';
import { EVENT_ID, POI_IDS, artistId, performanceId } from './ids';

const event_id = EVENT_ID;
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// Invented artists (HackStage rule 9.1: no real artist names, images or links without permission).
// spotify_url / youtube_url stay null; the columns are kept in case the organizers allow real artists.
const artist = (n: number, name: string, genre: string, bio: string): Artist => ({
  id: artistId(n),
  event_id,
  name,
  genre,
  image_url: null,
  bio,
  spotify_url: null,
  youtube_url: null,
});

export const mockArtists: Artist[] = [
  // Headliners
  artist(1, 'Nova Reyes', 'Melodic rap', 'Singer and rapper with dreamy, psychedelic hooks. Her second time on the Echo Fields main stage.'),
  artist(2, 'Kairo Blaze', 'Trap', 'Trap veteran with a huge catalog of hits the whole field knows by heart.'),
  artist(3, 'Vanta Kid', 'Rage', 'The loudest name in rage rap. Expect a dark stage and a nonstop mosh pit.'),
  artist(4, 'Marlo Vance', 'Trap', 'Rapper with a triplet flow and a decade of radio hits.'),
  artist(5, 'Zuri Lane', 'Amapiano pop', 'Singer who brings amapiano pop to the beach. Bring your dancing shoes.'),
  artist(6, 'Glitchbell', 'Rage', 'Distorted bells, huge 808s and a cult following. Third Echo Fields in a row.'),
  // International
  artist(7, 'Rocket Juno', 'Hip-hop', 'Rapid-fire flows and cartoon-level energy from the first second.'),
  artist(8, 'Ezra North', 'UK rap', 'UK rapper with a laid-back flow and melodic beats.'),
  artist(9, 'Dex Harlan', 'Hip-hop', 'Rapper behind the stadium chant everyone knows the words to.'),
  artist(10, 'Static Mo', 'Rage', 'Young underground rage rapper with fast, distorted beats.'),
  artist(11, 'Riot Twins', 'Rage', 'Duo with raw, high-energy punk-rap shows.'),
  // Romanian
  artist(12, 'Vlad Corsar', 'Rap', 'Romanian rapper with sharp storytelling and a loyal crowd that knows every line.'),
  artist(13, 'Andrei Solar', 'Urban pop', 'Romanian singer and producer with years of radio hits. A sunset singalong.'),
  artist(14, 'Blocul 90', 'Hip-hop', 'The Bucharest crew that has been rapping since the 90s. A history lesson you can jump to.'),
  artist(15, 'Rux', 'Trap', 'One of the leading voices of Romanian trap\'s new generation.'),
  artist(16, 'Tudor Vânt', 'Melodic trap', 'Romanian rapper known for melodic trap and big festival singalongs.'),
  artist(17, 'Max Recif', 'Trap', 'Romanian rapper with fast flows and heavy, club-ready beats.'),
  artist(18, 'Sabia', 'Trap', 'Romanian rapper with dark, hard-hitting trap and a wild live show.'),
  artist(19, 'Matei Rimă', 'Rap', 'Romanian rap veteran with clever lyrics and a crowd that raps along.'),
];

/**
 * Night one is happening now (some sets done, two live, Zuri Lane delayed 15 min);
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
    perf(1, 12, POI_IDS.stageMain, -3 * HOUR, -2 * HOUR), // Vlad Corsar
    perf(2, 1, POI_IDS.stageMain, -50 * MIN, 20 * MIN), // Nova Reyes, live
    perf(3, 2, POI_IDS.stageMain, 45 * MIN, 2 * HOUR), // Kairo Blaze
    perf(4, 13, POI_IDS.stageSunrise, -2 * HOUR, -1 * HOUR), // Andrei Solar
    perf(5, 5, POI_IDS.stageSunrise, 10 * MIN, 70 * MIN, 15), // Zuri Lane, delayed
    perf(6, 15, POI_IDS.stagePalm, -90 * MIN, -30 * MIN), // Rux
    perf(7, 7, POI_IDS.stagePalm, -15 * MIN, 45 * MIN), // Rocket Juno, live
    perf(18, 16, POI_IDS.stagePalm, 1 * HOUR, 2 * HOUR), // Tudor Vânt
    perf(15, 11, POI_IDS.stageDome, 1 * HOUR, 2 * HOUR), // Riot Twins
    perf(16, 10, POI_IDS.stageDome, 2.25 * HOUR, 3.5 * HOUR), // Static Mo
    // Night two
    perf(8, 14, POI_IDS.stageMain, night2 - 3 * HOUR, night2 - 2 * HOUR), // Blocul 90
    perf(9, 4, POI_IDS.stageMain, night2 - 90 * MIN, night2 - 15 * MIN), // Marlo Vance
    perf(10, 3, POI_IDS.stageMain, night2 + 15 * MIN, night2 + 90 * MIN), // Vanta Kid
    perf(11, 19, POI_IDS.stageSunrise, night2 - 2 * HOUR, night2 - 1 * HOUR), // Matei Rimă
    perf(12, 6, POI_IDS.stageSunrise, night2 - 30 * MIN, night2 + 45 * MIN), // Glitchbell
    perf(13, 17, POI_IDS.stagePalm, night2 - 105 * MIN, night2 - 45 * MIN), // Max Recif
    perf(14, 9, POI_IDS.stagePalm, night2 - 15 * MIN, night2 + 60 * MIN), // Dex Harlan
    perf(19, 18, POI_IDS.stageDome, night2 - 1 * HOUR, night2 + 30 * MIN), // Sabia
    perf(17, 8, POI_IDS.stageDome, night2 + 1 * HOUR, night2 + 2.5 * HOUR), // Nemzzz
  ];
}
