import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Activation, Alert, ExitWithStatus, GateStatus, Performance, QueueLevel } from '@redirect/shared';
import { api, isMockMode } from '../../../lib/api';
import { useFanEventId } from '../hooks/useFanEventId';
import { FAN_FEED_INTERVAL_MS, fanAlertFeed, subscribeDemoAlerts } from '../mocks/alerts';
import { notifyAlert } from '../notifications';
import { pushLiveAlert } from './liveAlerts';

const LEVELS: QueueLevel[] = ['low', 'medium', 'high'];
/** TEMP: mock-mode queue drift so the demo looks live. */
const DRIFT_MS = 30_000;

/**
 * Mounted ONCE in app/fan/_layout.tsx. Owns every fan realtime subscription and writes into the
 * query cache; hooks only read it. Never subscribe to api.*.subscribe* anywhere else.
 */
export function FanRealtime() {
  const eventId = useFanEventId();
  const qc = useQueryClient();

  useEffect(() => {
    if (!eventId) return;
    const perfKey = ['fan', 'lineup', eventId];
    const actKey = ['fan', 'activations', eventId];
    const exitKey = ['fan', 'exits', eventId];
    const alertKey = ['fan', 'alerts', eventId];

    const patchAct = (a: Activation) =>
      qc.setQueryData<Activation[]>(actKey, (prev) => prev?.map((x) => (x.id === a.id ? a : x)));
    const addAlert = (alert: Alert) => {
      if (!alert.audience.is_public) return;
      void notifyAlert(alert);
      pushLiveAlert(alert);
      qc.setQueryData<Alert[]>(alertKey, (prev) => (prev ? [alert, ...prev.filter((x) => x.id !== alert.id)] : prev));
    };

    if (__DEV__) console.log('[fan] realtime subscribe', eventId);
    const unsubs: (() => void)[] = [
      api.lineup.subscribeToPerformances(eventId, (p: Performance) =>
        qc.setQueryData<Performance[]>(perfKey, (prev) => (prev ? prev.map((x) => (x.id === p.id ? p : x)) : prev)),
      ),
      api.activations.subscribeToActivations(eventId, patchAct),
      api.exits.subscribeToExits(eventId, (gate: GateStatus) => {
        if (__DEV__) console.log('[fan] gate event', gate.poi_id, gate.is_open, gate.queue_level);
        const prev = qc.getQueryData<ExitWithStatus[]>(exitKey);
        if (!prev || !prev.some((e) => e.poi.id === gate.poi_id)) {
          void qc.invalidateQueries({ queryKey: exitKey });
          return;
        }
        qc.setQueryData<ExitWithStatus[]>(
          exitKey,
          prev.map((e) => (e.poi.id === gate.poi_id ? { ...e, gate: { ...e.gate, ...gate } } : e)),
        );
      }),
      api.offers.subscribeToOffers(eventId, () => {
        void qc.invalidateQueries({ queryKey: ['fan', 'offers'] });
        void qc.invalidateQueries({ queryKey: ['fan', 'claims'] });
      }),
      api.alerts.subscribeToAlerts(eventId, addAlert, { publicOnly: true }),
    ];

    if (isMockMode) {
      let i = 0;
      const feed = setInterval(() => {
        const t = fanAlertFeed[i++ % fanAlertFeed.length]!;
        const now = Date.now();
        addAlert({ ...t, id: `fan-feed-${now}`, event_id: eventId, author_id: null, audience: { is_public: true }, created_at: new Date(now).toISOString() });
      }, FAN_FEED_INTERVAL_MS);
      const drift = setInterval(() => {
        const list = qc.getQueryData<Activation[]>(actKey);
        if (!list?.length) return;
        const a = list[Math.floor(Math.random() * list.length)]!;
        const others = LEVELS.filter((l) => l !== a.queue_level);
        patchAct({ ...a, queue_level: others[Math.floor(Math.random() * others.length)]! });
      }, DRIFT_MS);
      unsubs.push(subscribeDemoAlerts(addAlert), () => clearInterval(feed), () => clearInterval(drift));
    }

    return () => unsubs.forEach((u) => u());
  }, [eventId, qc]);

  return null;
}
