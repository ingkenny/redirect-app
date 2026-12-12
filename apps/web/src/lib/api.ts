import { createRedirectApi } from '@redirect/shared';
import { supabase } from './supabase';

export type EventPhase = 'live' | 'exit' | 'cleanup' | 'ended';
export type Overview = { postsCovered?: number; postsRequired?: number; openIncidents?: number };
export type QueueLevel = 'low' | 'medium' | 'high';
export type Gate = {
  poi: { id: string; name: string };
  status: { is_open: boolean; queue_level: QueueLevel; wait_min: number };
};
type Unsub = () => void;

/**
 * Namespaces Robert has not shipped yet (see docs/CONTRACT.md).
 * Optional on purpose: delete each entry here once it exists in @redirect/shared.
 */
type Pending = {
  admin?: {
    setEventPhase(eventId: string, phase: EventPhase): Promise<unknown>;
    getLiveOverview(eventId: string): Promise<Overview>;
  };
  exits?: {
    listExits(eventId: string): Promise<Gate[]>;
    updateGateStatus(
      poiId: string,
      s: { isOpen: boolean; queueLevel: QueueLevel; waitMin: number },
    ): Promise<unknown>;
    subscribeToExits(eventId: string, cb: () => void): Unsub;
  };
  alerts?: { subscribeToAlerts(eventId: string, cb: () => void): Unsub };
  cleanup?: { subscribeToCleanup(eventId: string, cb: () => void): Unsub };
};

const base =
  process.env.NEXT_PUBLIC_USE_MOCKS === 'true'
    ? createRedirectApi({ mock: true })
    : createRedirectApi({ client: supabase });

export const api = base as typeof base & Pending;
