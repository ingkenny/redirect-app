'use client';
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Event, ExitWithStatus, GateStatusInput, QueueLevel } from '@redirect/shared';
import { api } from './api';
import { claimAutopilotLock, isAutopilotOn, markAutopilotRun } from './autopilot';
import { levelForWait, nextCrowdStep, stepWait, targetWait, targetZoneLevels } from './crowd-model';
import { keys } from './keys';

export const AUTOPILOT_INTERVAL_MS = 10_000;
/** A zone or gate someone changed by hand is left alone this long. */
const MANUAL_HOLD_MS = 5 * 60_000;
/** Zones moved per update (each by one level). */
const ZONES_PER_TICK = 2;

/**
 * Every 10 s, while the dashboard is open and the switch is on: moves the crowd heatmap
 * a small step (two zones, one level each) and nudges every open gate's waiting time (±2 min)
 * towards an estimate from the schedule and the crowd. Writes through the api, so phones
 * get it over realtime like any other change. Mounted once, in the event shell.
 */
export function useCrowdAutopilot(event: Event | undefined) {
  const qc = useQueryClient();
  // Our own writes (zone or gate id -> time), to tell them apart from manual changes.
  const ours = useRef(new Map<string, number>());
  const eventId = event?.id;

  useEffect(() => {
    if (!eventId) return;
    let running = false;

    /** Changed in the last 5 min by someone other than us. */
    const heldByHand = (id: string, updatedAt: string | undefined) => {
      if (!updatedAt) return false;
      const t = new Date(updatedAt).getTime();
      const mine = ours.current.get(id);
      const byUs = mine !== undefined && Math.abs(t - mine) < 15_000;
      return !byUs && Date.now() - t < MANUAL_HOLD_MS;
    };

    async function tick() {
      if (running || !eventId || document.visibilityState === 'hidden') return;
      if (!isAutopilotOn(eventId) || !claimAutopilotLock(eventId)) return;
      running = true;
      try {
        const [zones, pois, crowdList, performances, exits] = await Promise.all([
          qc.ensureQueryData({ queryKey: keys.zones(eventId), queryFn: () => api.map.listZones(eventId) }),
          qc.ensureQueryData({ queryKey: keys.pois(eventId), queryFn: () => api.map.listPois(eventId) }),
          qc.fetchQuery({ queryKey: keys.zoneCrowd(eventId), queryFn: () => api.map.listZoneCrowd(eventId), staleTime: 5_000 }),
          qc.ensureQueryData({ queryKey: keys.performances(eventId), queryFn: () => api.lineup.listPerformances(eventId) }),
          qc.fetchQuery({ queryKey: keys.exits(eventId), queryFn: () => api.exits.listExits(eventId), staleTime: 5_000 }),
        ]);
        const now = Date.now();
        const crowd = new Map<string, QueueLevel>(crowdList.map((c) => [c.zone_id, c.level]));

        // 1. Heatmap: up to two zones, one level each.
        const skip = new Set(crowdList.filter((c) => heldByHand(c.zone_id, c.updated_at)).map((c) => c.zone_id));
        const target = targetZoneLevels(zones, pois, performances, now);
        let moved = false;
        for (let i = 0; i < ZONES_PER_TICK; i++) {
          const move = nextCrowdStep(zones, crowd, target, skip);
          if (!move) break;
          const saved = await api.map.updateZoneCrowd(move.zoneId, { level: move.level });
          ours.current.set(move.zoneId, new Date(saved.updated_at).getTime());
          crowd.set(move.zoneId, move.level);
          skip.add(move.zoneId);
          moved = true;
        }
        if (moved) qc.invalidateQueries({ queryKey: keys.zoneCrowd(eventId) });

        // 2. Exits: each open gate drifts towards its estimate, at most ±2 min.
        const writes = (exits as ExitWithStatus[])
          .filter((x) => x.gate.is_open && !heldByHand(x.poi.id, x.gate.updated_at))
          .map((x) => {
            const wait = stepWait(x.gate.wait_min, targetWait(x, zones, crowd, pois, performances, now));
            const level = levelForWait(wait);
            const patch: GateStatusInput = {};
            if (wait !== x.gate.wait_min) patch.wait_min = wait;
            if (level !== x.gate.queue_level) patch.queue_level = level;
            return { x, patch };
          })
          .filter(({ patch }) => Object.keys(patch).length > 0);
        for (const { x, patch } of writes) {
          const gate = await api.exits.updateGateStatus(x.poi.id, patch);
          ours.current.set(x.poi.id, new Date(gate.updated_at).getTime());
        }
        if (writes.length) qc.invalidateQueries({ queryKey: keys.exits(eventId) });
        markAutopilotRun(eventId);
      } catch (e) {
        // Next tick tries again; nothing to show the organizer for a missed estimate.
        console.warn('Crowd autopilot skipped a beat:', e);
      } finally {
        running = false;
      }
    }

    const timer = setInterval(tick, AUTOPILOT_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [eventId, qc]);
}
