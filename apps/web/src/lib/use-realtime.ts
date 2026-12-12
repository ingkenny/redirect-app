'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import type { Event } from '@redirect/shared';
import { api } from './api';
import { titleCase } from './format';
import { keys } from './keys';

/**
 * One place that listens to every live channel through api.subscribe* and refreshes
 * the matching 'admin' queries. Mounted once in the event shell.
 */
export function useRealtime(event: Event | undefined) {
  const qc = useQueryClient();
  const router = useRouter();
  const announced = useRef(new Set<string>());
  const eventId = event?.id;
  const slug = event?.slug;

  useEffect(() => {
    if (!eventId || !slug) return;
    const refresh =
      (...ks: QueryKey[]) =>
      () => {
        for (const queryKey of ks) qc.invalidateQueries({ queryKey });
      };

    const unsubs = [
      api.alerts.subscribeToAlerts(eventId, refresh(keys.alerts(eventId), keys.overview(eventId))),
      api.incidents.subscribeToIncidents(eventId, (incident) => {
        refresh(keys.incidents(eventId), keys.overview(eventId))();
        // Toast once per new report (updates such as the AI triage arrive on the same channel).
        const fresh = Date.now() - new Date(incident.created_at).getTime() < 60_000;
        if (fresh && !announced.current.has(incident.id)) {
          announced.current.add(incident.id);
          toast.warning(`New incident: ${titleCase(incident.category)}`, {
            description: incident.description,
            duration: 10_000,
            action: { label: 'Open', onClick: () => router.push(`/events/${slug}/incidents?id=${incident.id}`) },
          });
        }
      }),
      api.crew.subscribeToCheckIns(eventId, refresh(keys.assignments(eventId), keys.overview(eventId))),
      api.exits.subscribeToExits(eventId, refresh(keys.exits(eventId))),
      api.cleanup.subscribeToCleanup(eventId, refresh(keys.cleanup(eventId), keys.cleanupZones(eventId))),
      api.lineup.subscribeToPerformances(eventId, refresh(keys.performances(eventId))),
      api.activations.subscribeToActivations(eventId, refresh(keys.activations(eventId))),
      api.map.subscribeToZoneCrowd(eventId, refresh(keys.zoneCrowd(eventId))),
      api.transport.subscribeToDepartures(eventId, refresh(keys.departures(eventId))),
      api.events.subscribeToPhase(eventId, (phase) => {
        qc.setQueryData<Event>(keys.event(slug), (old) => (old ? { ...old, phase } : old));
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [eventId, slug, qc, router]);
}
