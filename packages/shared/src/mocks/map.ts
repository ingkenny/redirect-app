// Black Sea beach festival in Costinesti (same layout as Maria's assets/fan/venue-map.svg).
// Map is landscape 1600x1000, coords 0..1: road, car parks and drop-off along the LEFT (west) edge
// with 2 entrances; festival grounds in the middle; beach and the sea along the RIGHT (east) edge.
import type { Poi, Zone, ZoneCrowd } from '../types/domain';
import type { PoiKind, QueueLevel, ZoneKind } from '../types/enums';
import { EVENT_ID, POI_IDS, ZONE_IDS } from './ids';

const event_id = EVENT_ID;

const z = (id: string, name: string, kind: ZoneKind, area_weight: number, polygon: Zone['polygon'], color: string): Zone => ({
  id, event_id, name, kind, polygon, color, area_weight,
});

const rect = (x1: number, y1: number, x2: number, y2: number): Zone['polygon'] => [
  { x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 },
];

export const mockZones: Zone[] = [
  z(ZONE_IDS.main, 'Main Field', 'stage', 3, [{ x: 0.57, y: 0.05 }, { x: 0.8, y: 0.05 }, { x: 0.82, y: 0.42 }, { x: 0.57, y: 0.42 }], '#E83FD0'),
  z(ZONE_IDS.palm, 'Palm Garden', 'stage', 2, rect(0.18, 0.05, 0.37, 0.34), '#1EC8FF'),
  z(ZONE_IDS.sunrise, 'Sunrise Beach', 'stage', 3, [{ x: 0.63, y: 0.58 }, { x: 0.84, y: 0.56 }, { x: 0.87, y: 0.92 }, { x: 0.63, y: 0.92 }], '#FF8A3D'),
  z(ZONE_IDS.dome, 'Driftwood Dome', 'stage', 1, rect(0.43, 0.63, 0.58, 0.86), '#39FF14'),
  z(ZONE_IDS.food, 'Food Court', 'food', 1.5, rect(0.4, 0.07, 0.54, 0.34), '#FFD23D'),
  z(ZONE_IDS.brands, 'Brand Alley', 'activation', 1, rect(0.21, 0.43, 0.57, 0.53), '#6A2BD9'),
  z(ZONE_IDS.camping, 'Camping', 'camping', 2.5, rect(0.18, 0.61, 0.4, 0.94), '#2EF59A'),
];

const p = (
  id: string, kind: PoiKind, name: string, x: number, y: number,
  zone_id: string | null = null, is_public = true, description: string | null = null,
): Poi => ({ id, event_id, name, kind, description, x, y, zone_id, is_public });

export const mockPois: Poi[] = [
  // Stages
  p(POI_IDS.stageMain, 'stage', 'Main Stage', 0.72, 0.18, ZONE_IDS.main),
  p(POI_IDS.stageSunrise, 'stage', 'Sunrise Stage', 0.8, 0.73, ZONE_IDS.sunrise, true, 'Right on the sand, facing the sunrise.'),
  p(POI_IDS.stagePalm, 'stage', 'Palm Stage', 0.25, 0.14, ZONE_IDS.palm),
  p(POI_IDS.stageDome, 'stage', 'Driftwood Dome', 0.5, 0.73, ZONE_IDS.dome, true, 'Small dome for late-night club sets.'),
  // Food court
  p(POI_IDS.foodBurger, 'food', 'Burger Shack', 0.43, 0.15, ZONE_IDS.food),
  p(POI_IDS.foodTacos, 'food', 'Taco Wave', 0.51, 0.15, ZONE_IDS.food),
  p(POI_IDS.foodPizza, 'food', 'Pizza Dune', 0.47, 0.27, ZONE_IDS.food),
  // WC
  p(POI_IDS.wcNorth, 'wc', 'WC North', 0.38, 0.05),
  p(POI_IDS.wcBeach, 'wc', 'WC Beach', 0.6, 0.95),
  p(POI_IDS.wcPalm, 'wc', 'WC Palm', 0.17, 0.38),
  p(POI_IDS.wcCamping, 'wc', 'WC Camping', 0.38, 0.97, ZONE_IDS.camping),
  // Water
  p(POI_IDS.water1, 'water', 'Water Refill', 0.38, 0.38),
  p(POI_IDS.water2, 'water', 'Water Refill Beach', 0.6, 0.56),
  p(POI_IDS.water3, 'water', 'Water Refill Camping', 0.3, 0.58),
  // First aid
  p(POI_IDS.medicMain, 'medic', 'First Aid', 0.55, 0.39),
  p(POI_IDS.medicBeach, 'medic', 'Lifeguard & First Aid', 0.85, 0.48),
  p(POI_IDS.medicCamping, 'medic', 'First Aid Camping', 0.21, 0.9, ZONE_IDS.camping),
  // Info
  p(POI_IDS.info, 'info', 'Info Point', 0.21, 0.29, null, true, 'Lost & found, maps, phone charging.'),
  p(POI_IDS.trainStation, 'info', 'Train station (walk)', 0.04, 0.05, null, true, 'Costinesti station, about 10 min on foot along the road.'),
  p(POI_IDS.shuttleStop, 'info', 'Shuttle stop', 0.09, 0.9, null, true, 'Night shuttles to Constanta and the resorts.'),
  // Entrances (west fence)
  p(POI_IDS.entranceNorth, 'entrance', 'North Entrance', 0.15, 0.24),
  p(POI_IDS.entranceWest, 'entrance', 'South Entrance', 0.15, 0.76),
  // Exits
  p(POI_IDS.exitNorth, 'exit', 'Exit A (North Road)', 0.3, 0.02, null, true, 'Straight to the road and the train station.'),
  p(POI_IDS.exitEast, 'exit', 'Exit B (Car Park)', 0.15, 0.5, null, true, 'Car parks, taxis and the drop-off loop.'),
  p(POI_IDS.exitBeach, 'exit', 'Exit C (Beach Path)', 0.84, 0.98, null, true, 'Walk south along the beach into the village.'),
  // Brand activation alley (invented brands)
  p(POI_IDS.actGlowza, 'activation', 'Glowza Neon Lab', 0.25, 0.48, ZONE_IDS.brands),
  p(POI_IDS.actSaltline, 'activation', 'Saltline Surf Sim', 0.34, 0.48, ZONE_IDS.brands),
  p(POI_IDS.actFizz, 'activation', 'Fizzwave Chill Bar', 0.43, 0.48, ZONE_IDS.brands),
  p(POI_IDS.actWavecraft, 'activation', 'Wavecraft Silent Disco', 0.52, 0.48, ZONE_IDS.brands),
  // Crew posts (not public)
  p(POI_IDS.postNorthGate, 'post', 'Post: North Entrance Security', 0.17, 0.19, null, false),
  p(POI_IDS.postBarrier, 'post', 'Post: Main Stage Barrier', 0.68, 0.24, ZONE_IDS.main, false),
  p(POI_IDS.postLifeguard, 'post', 'Post: Lifeguard Tower', 0.86, 0.62, null, false),
  p(POI_IDS.postInfo, 'post', 'Post: Info Crew', 0.24, 0.33, null, false),
];

/** Starting crowd per zone: busy at Main Field and the Food Court, quiet at the camping. */
export function buildMockZoneCrowd(now: number): ZoneCrowd[] {
  const levels: [string, QueueLevel, number][] = [
    [ZONE_IDS.main, 'high', 4],
    [ZONE_IDS.palm, 'medium', 9],
    [ZONE_IDS.sunrise, 'medium', 6],
    [ZONE_IDS.dome, 'low', 15],
    [ZONE_IDS.food, 'high', 2],
    [ZONE_IDS.brands, 'medium', 11],
    [ZONE_IDS.camping, 'low', 20],
  ];
  return levels.map(([zone_id, level, minAgo]) => ({
    zone_id,
    level,
    updated_at: new Date(now - minAgo * 60 * 1000).toISOString(),
  }));
}
