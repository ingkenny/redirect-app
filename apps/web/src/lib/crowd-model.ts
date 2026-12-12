// Crowd and exit-queue estimates for the autopilot (no AI, no sensors).
// The schedule says where people are pulled to; the zone crowd says how full each area is;
// exits near busy areas (and near stages whose set just ended) get longer queues.
import {
  distance,
  isPointInPolygon,
  QUEUE_LEVELS,
  withDelay,
  type ExitWithStatus,
  type Performance,
  type Poi,
  type QueueLevel,
  type Zone,
  type ZoneKind,
} from '@redirect/shared';
import { centroid } from '@/components/map/VenueCanvas';

const MIN = 60_000;
const step = (l: QueueLevel) => QUEUE_LEVELS.indexOf(l);

/** Where the sets are right now, per stage poi. */
function stageState(performances: Performance[], now: number) {
  const live = new Set<string>();
  const soon = new Set<string>();
  const justEnded = new Map<string, number>(); // stage poi id -> minutes since the set ended
  for (const raw of performances) {
    const p = withDelay(raw);
    const start = new Date(p.starts_at).getTime();
    const end = new Date(p.ends_at).getTime();
    if (start <= now && now < end) live.add(p.stage_poi_id);
    else if (start > now && start - now <= 20 * MIN) soon.add(p.stage_poi_id);
    else if (end <= now && now - end <= 20 * MIN) {
      const ago = (now - end) / MIN;
      justEnded.set(p.stage_poi_id, Math.min(justEnded.get(p.stage_poi_id) ?? Infinity, ago));
    }
  }
  return { live, soon, justEnded };
}

const BASELINE: Record<ZoneKind, QueueLevel> = {
  stage: 'low',
  food: 'low',
  activation: 'low',
  camping: 'low',
  backstage: 'low',
  entrance: 'low',
  beach: 'medium',
  general: 'low',
};

/** The crowd level each zone should drift towards, from what is happening on the schedule. */
export function targetZoneLevels(zones: Zone[], pois: Poi[], performances: Performance[], now = Date.now()): Map<string, QueueLevel> {
  const { live, soon, justEnded } = stageState(performances, now);
  const anyLive = live.size > 0;
  const changeover = justEnded.size > 0;
  const out = new Map<string, QueueLevel>();
  for (const z of zones) {
    const stages = pois.filter((p) => p.kind === 'stage' && (p.zone_id === z.id || isPointInPolygon(p, z.polygon)));
    let level = BASELINE[z.kind];
    if (stages.some((s) => live.has(s.id))) level = 'high';
    else if (stages.some((s) => soon.has(s.id) || justEnded.has(s.id))) level = 'medium';
    else if (z.kind === 'food') level = changeover ? 'high' : anyLive ? 'medium' : 'low';
    else if (z.kind === 'activation') level = anyLive || changeover ? 'medium' : 'low';
    out.set(z.id, level);
  }
  return out;
}

/**
 * One gentle move for the heatmap: a single zone, a single level, towards its target.
 * When every zone is on target, nudge a random one so something moves on every update (it drifts back later).
 */
export function nextCrowdStep(
  zones: Zone[],
  current: Map<string, QueueLevel>,
  target: Map<string, QueueLevel>,
  skip: Set<string>,
  rand: () => number = Math.random,
): { zoneId: string; level: QueueLevel } | null {
  const free = zones.filter((z) => !skip.has(z.id));
  if (!free.length) return null;
  const gaps = free
    .map((z) => ({ z, cur: current.get(z.id) ?? 'low', tgt: target.get(z.id) ?? 'low' }))
    .filter((g) => g.cur !== g.tgt);
  if (gaps.length) {
    const biggest = Math.max(...gaps.map((g) => Math.abs(step(g.tgt) - step(g.cur))));
    const pool = gaps.filter((g) => Math.abs(step(g.tgt) - step(g.cur)) === biggest);
    const g = pool[Math.floor(rand() * pool.length)]!;
    const dir = step(g.tgt) > step(g.cur) ? 1 : -1;
    return { zoneId: g.z.id, level: QUEUE_LEVELS[step(g.cur) + dir]! };
  }
  const calm = free.filter((z) => z.kind !== 'camping' && z.kind !== 'backstage');
  if (!calm.length) return null;
  const z = calm[Math.floor(rand() * calm.length)]!;
  const cur = step(current.get(z.id) ?? 'low');
  const dir = cur === 0 ? 1 : cur === QUEUE_LEVELS.length - 1 ? -1 : rand() < 0.5 ? -1 : 1;
  return { zoneId: z.id, level: QUEUE_LEVELS[cur + dir]! };
}

const INTENSITY: Record<QueueLevel, number> = { low: 0.3, medium: 0.62, high: 1 };

/** Waiting minutes an exit should drift towards: people from nearby busy zones, plus a rush after nearby sets end. */
export function targetWait(
  exit: ExitWithStatus,
  zones: Zone[],
  crowd: Map<string, QueueLevel>,
  pois: Poi[],
  performances: Performance[],
  now = Date.now(),
): number {
  let pressure = 0;
  for (const z of zones) {
    const level = crowd.get(z.id);
    if (!level) continue;
    const d = distance(centroid(z.polygon), exit.poi);
    pressure += INTENSITY[level] * (z.area_weight || 1) * Math.exp(-d / 0.3);
  }
  const { justEnded } = stageState(performances, now);
  for (const [stageId, ago] of justEnded) {
    const stage = pois.find((p) => p.id === stageId);
    if (!stage) continue;
    // Biggest right after the set, fading over ~20 min.
    pressure += 2.5 * Math.exp(-distance(stage, exit.poi) / 0.35) * Math.max(0, 1 - ago / 20);
  }
  return Math.round(Math.min(45, Math.max(2, 2 + pressure * 6)));
}

/** At most ±2 minutes per update (every 10 s): visible movement, never a jump. */
export const MAX_WAIT_STEP = 2;
export function stepWait(current: number, target: number): number {
  return current + Math.max(-MAX_WAIT_STEP, Math.min(MAX_WAIT_STEP, target - current));
}

export function levelForWait(min: number): QueueLevel {
  return min < 8 ? 'low' : min < 18 ? 'medium' : 'high';
}
