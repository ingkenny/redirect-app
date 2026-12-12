'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { Event, Membership } from '@redirect/shared';

type EventContextValue = { event: Event; membership: Membership };

const EventContext = createContext<EventContextValue | null>(null);

export function EventProvider({ value, children }: { value: EventContextValue; children: ReactNode }) {
  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

/** The current event and the organizer's membership. Only inside /events/[slug]. */
export function useEvent(): EventContextValue {
  const ctx = useContext(EventContext);
  if (!ctx) throw new Error('useEvent must be used inside the event layout');
  return ctx;
}
