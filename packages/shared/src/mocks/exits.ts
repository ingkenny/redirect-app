import type { GateStatus } from '../types/domain';
import type { QueueLevel } from '../types/enums';
import { POI_IDS, USER_IDS } from './ids';

const MIN = 60 * 1000;

export function buildMockGateStatuses(now: number): GateStatus[] {
  const g = (poi_id: string, queue_level: QueueLevel, wait_min: number, ago: number): GateStatus => ({
    poi_id,
    is_open: true,
    queue_level,
    wait_min,
    updated_by: USER_IDS.staff,
    updated_at: new Date(now - ago * MIN).toISOString(),
  });
  return [
    g(POI_IDS.exitNorth, 'medium', 12, 4),
    g(POI_IDS.exitEast, 'low', 4, 9),
    g(POI_IDS.exitBeach, 'high', 25, 2),
  ];
}

/** Typical wait for each level, used when the mock queues drift. */
export const MOCK_WAIT_BY_LEVEL: Record<QueueLevel, number> = { low: 4, medium: 12, high: 25 };
