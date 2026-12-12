import type { Poi, Point } from '../types/domain';
import type { PoiKind } from '../types/enums';

/** Width / height of the demo venue map image (1600x1000). */
export const MAP_ASPECT_RATIO = 1.6;

export interface Size {
  width: number;
  height: number;
}

/** Relative (0..1) -> pixels on a rendered map of `size`. */
export function toPixels(point: Point, size: Size): Point {
  return { x: point.x * size.width, y: point.y * size.height };
}

/** Pixels on a rendered map of `size` -> relative (0..1), clamped to the map. */
export function fromPixels(point: Point, size: Size): Point {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { x: clamp(point.x / size.width), y: clamp(point.y / size.height) };
}

/**
 * Distance between two relative points, in "map heights"
 * (x is scaled by the aspect ratio so distances are not squashed).
 */
export function distance(a: Point, b: Point, aspectRatio: number = MAP_ASPECT_RATIO): number {
  const dx = (a.x - b.x) * aspectRatio;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Closest poi to a point, optionally only of some kinds. */
export function nearestPoi(point: Point, pois: Poi[], kinds?: PoiKind[]): Poi | null {
  let best: Poi | null = null;
  let bestDistance = Infinity;
  for (const poi of pois) {
    if (kinds && !kinds.includes(poi.kind)) continue;
    const d = distance(point, poi);
    if (d < bestDistance) {
      best = poi;
      bestDistance = d;
    }
  }
  return best;
}

/** Ray-casting point-in-polygon test, for "which zone am I in". */
export function isPointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}
