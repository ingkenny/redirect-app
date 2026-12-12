// Seaside festival layout (same as Maria's VenueMap mocks). Venue image is landscape ~1600x1000:
// road + gates along the top, festival grounds in the middle, beach and sea along the bottom.
import type { Poi, Zone } from '../types/domain';
import type { PoiKind, ZoneKind } from '../types/enums';
import { EVENT_ID, POI_IDS, ZONE_IDS } from './ids';

const event_id = EVENT_ID;

const z = (id: string, name: string, kind: ZoneKind, area_weight: number, polygon: Zone['polygon'], color: string): Zone => ({
  id, event_id, name, kind, polygon, color, area_weight,
});

export const mockZones: Zone[] = [
  z(ZONE_IDS.main, 'Main Field', 'stage', 3, [{ x: 0.28, y: 0.06 }, { x: 0.66, y: 0.06 }, { x: 0.66, y: 0.36 }, { x: 0.28, y: 0.36 }], '#E83FD0'),
  z(ZONE_IDS.palm, 'Palm Garden', 'stage', 2, [{ x: 0.04, y: 0.2 }, { x: 0.24, y: 0.2 }, { x: 0.24, y: 0.54 }, { x: 0.04, y: 0.54 }], '#1EC8FF'),
  z(ZONE_IDS.sunrise, 'Sunrise Beach', 'stage', 3, [{ x: 0.62, y: 0.54 }, { x: 0.96, y: 0.5 }, { x: 0.96, y: 0.8 }, { x: 0.62, y: 0.8 }], '#FF8A3D'),
  z(ZONE_IDS.food, 'Food Court', 'food', 1.5, [{ x: 0.3, y: 0.42 }, { x: 0.56, y: 0.42 }, { x: 0.56, y: 0.62 }, { x: 0.3, y: 0.62 }], '#FFD23D'),
  z(ZONE_IDS.brands, 'Brand Alley', 'activation', 1, [{ x: 0.7, y: 0.08 }, { x: 0.95, y: 0.08 }, { x: 0.95, y: 0.4 }, { x: 0.7, y: 0.4 }], '#6A2BD9'),
];

const p = (
  id: string, kind: PoiKind, name: string, x: number, y: number,
  zone_id: string | null = null, is_public = true, description: string | null = null,
): Poi => ({ id, event_id, name, kind, description, x, y, zone_id, is_public });

export const mockPois: Poi[] = [
  // Stages
  p(POI_IDS.stageMain, 'stage', 'Main Stage', 0.47, 0.11, ZONE_IDS.main),
  p(POI_IDS.stageSunrise, 'stage', 'Sunrise Stage', 0.82, 0.6, ZONE_IDS.sunrise),
  p(POI_IDS.stagePalm, 'stage', 'Palm Stage', 0.13, 0.28, ZONE_IDS.palm),
  // Food
  p(POI_IDS.foodBurger, 'food', 'Burger Shack', 0.35, 0.48, ZONE_IDS.food),
  p(POI_IDS.foodTacos, 'food', 'Taco Wave', 0.5, 0.48, ZONE_IDS.food),
  p(POI_IDS.foodPizza, 'food', 'Pizza Dune', 0.42, 0.57, ZONE_IDS.food),
  // Services
  p(POI_IDS.wcNorth, 'wc', 'WC North', 0.24, 0.08),
  p(POI_IDS.wcBeach, 'wc', 'WC Beach', 0.58, 0.74),
  p(POI_IDS.wcPalm, 'wc', 'WC Palm', 0.07, 0.62),
  p(POI_IDS.water1, 'water', 'Water Refill', 0.27, 0.4),
  p(POI_IDS.water2, 'water', 'Water Refill Beach', 0.68, 0.47),
  p(POI_IDS.medicMain, 'medic', 'First Aid', 0.61, 0.4),
  p(POI_IDS.medicBeach, 'medic', 'Lifeguard & First Aid', 0.38, 0.78),
  p(POI_IDS.info, 'info', 'Info Point', 0.19, 0.12, null, true, 'Lost & found, maps, phone charging.'),
  // Gates
  p(POI_IDS.entranceNorth, 'entrance', 'North Gate', 0.34, 0.03),
  p(POI_IDS.entranceWest, 'entrance', 'West Gate', 0.02, 0.42),
  p(POI_IDS.exitNorth, 'exit', 'Exit A (North)', 0.6, 0.03, null, true, 'Shuttle buses to the city centre.'),
  p(POI_IDS.exitEast, 'exit', 'Exit B (East)', 0.98, 0.3, null, true, 'Taxi and ride-share zone.'),
  p(POI_IDS.exitBeach, 'exit', 'Exit C (Beach Path)', 0.03, 0.74, null, true, 'Walking path to the old town.'),
  // Brand activations (invented brands)
  p(POI_IDS.actGlowza, 'activation', 'Glowza Neon Lab', 0.76, 0.16, ZONE_IDS.brands),
  p(POI_IDS.actSaltline, 'activation', 'Saltline Surf Sim', 0.89, 0.16, ZONE_IDS.brands),
  p(POI_IDS.actFizz, 'activation', 'Fizzwave Chill Bar', 0.76, 0.32, ZONE_IDS.brands),
  p(POI_IDS.actWavecraft, 'activation', 'Wavecraft Silent Disco', 0.89, 0.32, ZONE_IDS.brands),
  // Crew posts (not public)
  p(POI_IDS.postNorthGate, 'post', 'Post: North Gate Security', 0.38, 0.07, null, false),
  p(POI_IDS.postBarrier, 'post', 'Post: Main Stage Barrier', 0.47, 0.2, ZONE_IDS.main, false),
  p(POI_IDS.postLifeguard, 'post', 'Post: Lifeguard Tower', 0.5, 0.82, null, false),
  p(POI_IDS.postInfo, 'post', 'Post: Info Crew', 0.23, 0.16, null, false),
];
