import type { ExitWithStatus, Point, RankedExit } from '../types/domain';
import { distance } from './map';

/**
 * Walking minutes for one "map height" of distance. The demo venue is about
 * 600 m tall and people walk ~70 m/min in a crowd, so ~9 min per map height.
 */
export const WALK_MIN_PER_MAP_UNIT = 9;

export function walkMinutes(from: Point, to: Point): number {
  return Math.max(1, Math.round(distance(from, to) * WALK_MIN_PER_MAP_UNIT));
}

/** Total minutes to get out through this exit (wait + walk), or null if the gate is closed. */
export function scoreExit(exit: ExitWithStatus, from: Point): number | null {
  if (!exit.gate.is_open) return null;
  return exit.gate.wait_min + walkMinutes(from, exit.poi);
}

/** Exits best first; closed gates go last. */
export function rankExits(exits: ExitWithStatus[], from: Point): RankedExit[] {
  return exits
    .map((exit) => ({ ...exit, walk_min: walkMinutes(from, exit.poi), total_min: scoreExit(exit, from) }))
    .sort((a, b) => (a.total_min ?? Infinity) - (b.total_min ?? Infinity));
}
