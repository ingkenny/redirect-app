// TEMP: replace with @redirect/shared
// Local copies of the shared map types (PLAN.local.md, "Model de date": tables `pois`, `zones`),
// snake_case like the DB columns. Positions are RELATIVE to the venue image (0..1, origin top-left).

export type PoiKind = 'stage' | 'food' | 'wc' | 'water' | 'medic' | 'activation' | 'info' | 'entrance' | 'exit' | 'post';

export type RelPoint = { x: number; y: number };

export type Poi = {
  id: string;
  event_id: string;
  name: string;
  kind: PoiKind;
  /** 0..1 relative to venue map width */
  x: number;
  /** 0..1 relative to venue map height */
  y: number;
  zone_id: string | null;
  is_public: boolean;
};

export type Zone = {
  id: string;
  event_id: string;
  name: string;
  /** Not enumerated in the plan yet. */
  kind: string;
  /** Closed polygon, relative coords (0..1). */
  polygon: RelPoint[];
  color: string | null;
  area_weight: number;
};
