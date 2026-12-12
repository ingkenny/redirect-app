'use client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from './api';

/** Subscribes through api.* and invalidates the matching 'admin' queries. Skips what isn't shipped yet. */
export function useRealtime(eventId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!eventId) return;
    const refresh = (key: string) => () =>
      qc.invalidateQueries({ queryKey: ['admin', key, eventId] });
    const unsubs = [
      api.alerts?.subscribeToAlerts(eventId, refresh('alerts')),
      api.exits?.subscribeToExits(eventId, refresh('exits')),
      api.cleanup?.subscribeToCleanup(eventId, refresh('cleanup')),
    ];
    return () => unsubs.forEach((u) => u?.());
  }, [eventId, qc]);
}
