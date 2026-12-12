// TEMP: replace with @redirect/shared mocks once packages/shared/src/mocks/map.ts has POIs and zones
// (same ids as supabase/seed.sql). Until then this is the only map data for the demo.
// Fictional seaside festival "Echo Fields 2026". Venue is landscape (~1600x1000, like the plan's map PNG):
// road + gates along the top, festival grounds in the middle, beach and the sea along the bottom edge.
// All brands and names are invented.
import { EVENT_ID, type Poi, type PoiKind, type Zone, type ZoneKind } from '@redirect/shared';

const event_id = EVENT_ID;

const z = (id: string, name: string, kind: ZoneKind, area_weight: number, polygon: Zone['polygon'], color: string): Zone => ({
  id, event_id, name, kind, polygon, color, area_weight,
});

export const mockZones: Zone[] = [
  z('zone-main', 'Main Field', 'stage', 3, [{ x: 0.28, y: 0.06 }, { x: 0.66, y: 0.06 }, { x: 0.66, y: 0.36 }, { x: 0.28, y: 0.36 }], '#E83FD0'),
  z('zone-palm', 'Palm Garden', 'stage', 2, [{ x: 0.04, y: 0.2 }, { x: 0.24, y: 0.2 }, { x: 0.24, y: 0.54 }, { x: 0.04, y: 0.54 }], '#1EC8FF'),
  z('zone-sunrise', 'Sunrise Beach', 'stage', 3, [{ x: 0.62, y: 0.54 }, { x: 0.96, y: 0.5 }, { x: 0.96, y: 0.8 }, { x: 0.62, y: 0.8 }], '#FF8A3D'),
  z('zone-food', 'Food Court', 'food', 1.5, [{ x: 0.3, y: 0.42 }, { x: 0.56, y: 0.42 }, { x: 0.56, y: 0.62 }, { x: 0.3, y: 0.62 }], '#FFD23D'),
  z('zone-brands', 'Brand Alley', 'general', 1, [{ x: 0.7, y: 0.08 }, { x: 0.95, y: 0.08 }, { x: 0.95, y: 0.4 }, { x: 0.7, y: 0.4 }], '#6A2BD9'),
];

const p = (id: string, kind: PoiKind, name: string, x: number, y: number, zone_id: string | null = null, is_public = true): Poi => ({
  id, event_id, name, kind, description: null, x, y, zone_id, is_public,
});

export const mockPois: Poi[] = [
  // Stages
  p('poi-stage-main', 'stage', 'Main Stage', 0.47, 0.11, 'zone-main'),
  p('poi-stage-sunrise', 'stage', 'Sunrise Stage', 0.82, 0.6, 'zone-sunrise'),
  p('poi-stage-palm', 'stage', 'Palm Stage', 0.13, 0.28, 'zone-palm'),
  // Food
  p('poi-food-burger', 'food', 'Burger Shack', 0.35, 0.48, 'zone-food'),
  p('poi-food-tacos', 'food', 'Taco Wave', 0.5, 0.48, 'zone-food'),
  p('poi-food-pizza', 'food', 'Pizza Dune', 0.42, 0.57, 'zone-food'),
  // Services
  p('poi-wc-north', 'wc', 'WC North', 0.24, 0.08),
  p('poi-wc-beach', 'wc', 'WC Beach', 0.58, 0.74),
  p('poi-wc-palm', 'wc', 'WC Palm', 0.07, 0.62),
  p('poi-water-1', 'water', 'Water Refill', 0.27, 0.4),
  p('poi-water-2', 'water', 'Water Refill Beach', 0.68, 0.47),
  p('poi-medic-main', 'medic', 'First Aid', 0.61, 0.4),
  p('poi-medic-beach', 'medic', 'Lifeguard & First Aid', 0.38, 0.78),
  p('poi-info', 'info', 'Info Point', 0.19, 0.12),
  // Gates
  p('poi-entrance-north', 'entrance', 'North Gate', 0.34, 0.03),
  p('poi-entrance-west', 'entrance', 'West Gate', 0.02, 0.42),
  p('poi-exit-north', 'exit', 'Exit A (North)', 0.6, 0.03),
  p('poi-exit-east', 'exit', 'Exit B (East)', 0.98, 0.3),
  p('poi-exit-beach', 'exit', 'Exit C (Beach Path)', 0.03, 0.74),
  // Brand activations (invented brands)
  p('poi-act-glowza', 'activation', 'Glowza Neon Lab', 0.76, 0.16, 'zone-brands'),
  p('poi-act-saltline', 'activation', 'Saltline Surf Sim', 0.89, 0.16, 'zone-brands'),
  p('poi-act-fizz', 'activation', 'Fizzwave Chill Bar', 0.76, 0.32, 'zone-brands'),
  p('poi-act-wavecraft', 'activation', 'Wavecraft Silent Disco', 0.89, 0.32, 'zone-brands'),
  // Crew posts (not public; callers filter by is_public)
  p('poi-post-north-gate', 'post', 'Post: North Gate Security', 0.38, 0.07, null, false),
  p('poi-post-barrier', 'post', 'Post: Main Stage Barrier', 0.47, 0.2, 'zone-main', false),
  p('poi-post-lifeguard', 'post', 'Post: Lifeguard Tower', 0.5, 0.82, null, false),
  p('poi-post-info', 'post', 'Post: Info Crew', 0.23, 0.16, null, false),
];

export const mockPublicPois = mockPois.filter((poi) => poi.is_public);
