// TEMP: local zone crowd mock. packages/shared has no api.map.listZoneCrowd / subscribeToZoneCrowd yet.
// Replace with Robert's api once it exists, then delete this file.
import type { QueueLevel, Zone } from '@redirect/shared';

export type ZoneCrowd = { zone_id: string; level: QueueLevel; updated_at: string };

const LEVELS: QueueLevel[] = ['low', 'medium', 'high'];
const state = new Map<string, ZoneCrowd>();
const listeners = new Set<(c: ZoneCrowd) => void>();
let timer: ReturnType<typeof setInterval> | undefined;
let zoneIds: string[] = [];

const pick = () => LEVELS[Math.floor(Math.random() * LEVELS.length)]!;

export function listMockZoneCrowd(zones: Zone[]): ZoneCrowd[] {
  zoneIds = zones.filter((z) => z.kind !== 'backstage').map((z) => z.id);
  for (const id of zoneIds) {
    if (!state.has(id)) state.set(id, { zone_id: id, level: pick(), updated_at: new Date().toISOString() });
  }
  return zoneIds.map((id) => state.get(id)!);
}

/** One random zone changes level every ~30 s. */
export function subscribeMockZoneCrowd(cb: (c: ZoneCrowd) => void): () => void {
  listeners.add(cb);
  timer ??= setInterval(() => {
    if (zoneIds.length === 0) return;
    const id = zoneIds[Math.floor(Math.random() * zoneIds.length)]!;
    const prev = state.get(id);
    const level = LEVELS.filter((l) => l !== prev?.level)[Math.floor(Math.random() * 2)]!;
    const next: ZoneCrowd = { zone_id: id, level, updated_at: new Date().toISOString() };
    state.set(id, next);
    listeners.forEach((l) => l(next));
  }, 30_000);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
