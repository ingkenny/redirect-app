import type { Alert } from '@redirect/shared';
import { createContext, useContext, type ReactNode } from 'react';

import { useCrewAlerts } from './useCrewAlerts';

type Value = { handleAlert: (alert: Alert) => void };

const CrewAlertsContext = createContext<Value>({ handleAlert: () => undefined });

/** Runs the live alert subscription once for all crew screens. */
export function CrewAlertsProvider({ children }: { children: ReactNode }) {
  const value = useCrewAlerts();
  return <CrewAlertsContext.Provider value={value}>{children}</CrewAlertsContext.Provider>;
}

export const useCrewAlertsContext = () => useContext(CrewAlertsContext);
