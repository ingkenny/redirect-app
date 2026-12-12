'use client';
import { useEffect, useMemo, useState } from 'react';
import { isPointInPolygon, type Point, type Poi, type PoiKind, type QueueLevel, type Zone, type ZoneCrowd } from '@redirect/shared';
import { centroid, MAP_H, MAP_W } from '@/components/map/VenueCanvas';

/*
 * Approximate crowd density, drawn as a classic heatmap.
 * The api only knows one crowd level per zone, so we spread it around the
 * places that pull people in: a packed Main Stage is red in front of the stage
 * and fades out towards the edges of the field.
 */

/** How strongly each kind of point attracts people (0 = not at all). */
const PULL: Record<PoiKind, number> = {
  stage: 1,
  activation: 0.6,
  food: 0.55,
  entrance: 0.45,
  exit: 0.45,
  water: 0.3,
  wc: 0.3,
  info: 0.2,
  medic: 0.15,
  post: 0,
};

const LEVEL_INTENSITY: Record<QueueLevel, number> = { low: 0.3, medium: 0.62, high: 1 };

/** The crowd stands in front of a stage, not on it: move the hotspot this far towards the middle of the zone. */
const STAGE_SHIFT = 0.4;

/** Classic heatmap scale: blue -> cyan -> green -> yellow -> red. */
const STOPS: [number, [number, number, number]][] = [
  [0, [40, 80, 255]],
  [0.25, [0, 200, 255]],
  [0.5, [57, 255, 20]],
  [0.75, [255, 220, 40]],
  [1, [255, 40, 60]],
];

function heatRgb(v: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, v));
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i]!;
    const [t0, c0] = STOPS[i - 1]!;
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return [0, 1, 2].map((j) => Math.round(c0[j]! + (c1[j]! - c0[j]!) * k)) as [number, number, number];
    }
  }
  return STOPS[STOPS.length - 1]![1];
}

export function heatColor(v: number): string {
  const [r, g, b] = heatRgb(v);
  return `rgb(${r},${g},${b})`;
}

const BANDS: { max: number; label: string }[] = [
  { max: 0.2, label: 'Few people' },
  { max: 0.45, label: 'Quiet' },
  { max: 0.7, label: 'Busy' },
  { max: 1.01, label: 'Packed' },
];
export const densityLabel = (v: number) => BANDS.find((b) => v < b.max)!.label;

/** Polygon area in map pixels (shoelace). */
function areaPx(polygon: Point[]): number {
  let a = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i]!;
    const q = polygon[(i + 1) % polygon.length]!;
    a += p.x * MAP_W * q.y * MAP_H - q.x * MAP_W * p.y * MAP_H;
  }
  return Math.abs(a) / 2;
}

function hotspotsFor(zone: Zone, pois: Poi[]): { x: number; y: number; pull: number }[] {
  const c = centroid(zone.polygon);
  const inside = pois.filter((p) => PULL[p.kind] > 0 && (p.zone_id === zone.id || isPointInPolygon(p, zone.polygon)));
  const spots = inside.map((p) => {
    const k = p.kind === 'stage' ? STAGE_SHIFT : 0;
    return { x: p.x + (c.x - p.x) * k, y: p.y + (c.y - p.y) * k, pull: PULL[p.kind] };
  });
  // Nothing pulls people anywhere in particular: they spread around the middle.
  return spots.length ? spots : [{ x: c.x, y: c.y, pull: 0.55 }];
}

export type CrowdField = (p: Point) => number;

/**
 * Estimated crowd density (0..1) at any point of the map: strongest at each
 * hotspot of a rated zone, fading smoothly with distance (also past the zone edge).
 */
export function crowdField(zones: Zone[], pois: Poi[], crowd: Map<string, ZoneCrowd>): CrowdField {
  const bases: { polygon: Point[]; base: number }[] = [];
  const spots: { x: number; y: number; v: number; r2: number }[] = [];
  for (const zone of zones) {
    const level = crowd.get(zone.id)?.level;
    if (!level) continue;
    const intensity = LEVEL_INTENSITY[level];
    const size = Math.sqrt(areaPx(zone.polygon));
    bases.push({ polygon: zone.polygon, base: intensity * 0.1 });
    for (const s of hotspotsFor(zone, pois)) {
      const r = size * (0.2 + 0.26 * s.pull) * (0.8 + 0.3 * intensity);
      spots.push({ x: s.x * MAP_W, y: s.y * MAP_H, v: intensity * (0.45 + 0.55 * s.pull), r2: r * r });
    }
  }
  return (p) => {
    const px = p.x * MAP_W;
    const py = p.y * MAP_H;
    // Contributions add up, but never above 1.
    let empty = 1;
    for (const b of bases) if (isPointInPolygon(p, b.polygon)) empty *= 1 - b.base;
    for (const s of spots) {
      const d2 = ((px - s.x) ** 2 + (py - s.y) ** 2) / s.r2;
      if (d2 < 9) empty *= 1 - s.v * Math.exp(-2.2 * d2);
    }
    return 1 - empty;
  };
}

/** Average density over the zone (sampled on a fine grid of points inside it). */
export function zoneAverage(zone: Zone, field: CrowdField): number {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < 80; i++) {
    for (let j = 0; j < 50; j++) {
      const p = { x: (i + 0.5) / 80, y: (j + 0.5) / 50 };
      if (!isPointInPolygon(p, zone.polygon)) continue;
      sum += field(p);
      n++;
    }
  }
  return n ? sum / n : 0;
}

/** Raster size of the heatmap (map / 4); the browser scales it up smoothly. */
const RASTER_W = 400;
const RASTER_H = 250;

function renderHeat(field: CrowdField): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = RASTER_W;
  canvas.height = RASTER_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(RASTER_W, RASTER_H);
  for (let y = 0; y < RASTER_H; y++) {
    for (let x = 0; x < RASTER_W; x++) {
      const v = field({ x: (x + 0.5) / RASTER_W, y: (y + 0.5) / RASTER_H });
      if (v < 0.03) continue;
      const [r, g, b] = heatRgb(v);
      const i = (y * RASTER_W + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      // Faint where few people are, solid where it is packed.
      img.data[i + 3] = Math.round(Math.min(0.82, 0.15 + v * 0.85) * 255 * Math.min(1, v / 0.12));
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

/** SVG layer for VenueCanvas' `underlay`: the heatmap image, smoothed. */
export function CrowdHeat({ field }: { field: CrowdField }) {
  const url = useMemo(() => renderHeat(field), [field]);
  // Keep the previous image under the new one while it fades in (no hard jumps on every update).
  const [layers, setLayers] = useState<{ url: string; n: number }[]>([]);
  useEffect(() => {
    if (!url) return;
    setLayers((l) => (l.at(-1)?.url === url ? l : [...l, { url, n: (l.at(-1)?.n ?? 0) + 1 }].slice(-2)));
  }, [url]);
  if (!layers.length) return null;
  return (
    <g pointerEvents="none">
      <defs>
        <filter id="heat-smooth" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      {layers.map((layer, i) => (
        <image key={layer.n} href={layer.url} x={0} y={0} width={MAP_W} height={MAP_H} preserveAspectRatio="none" filter="url(#heat-smooth)" opacity={i === 0 && layers.length > 1 ? 1 : undefined}>
          {i === layers.length - 1 && layers.length > 1 && <animate attributeName="opacity" from="0" to="1" dur="1.5s" fill="freeze" />}
        </image>
      ))}
    </g>
  );
}

/** Horizontal legend bar for the heat scale. */
export function HeatLegend() {
  const bg = `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((v) => heatColor(v)).join(', ')})`;
  return (
    <span className="inline-flex items-center gap-2">
      <span>Quiet</span>
      <span className="h-2.5 w-28 rounded-full" style={{ background: bg }} aria-hidden />
      <span>Packed</span>
    </span>
  );
}
