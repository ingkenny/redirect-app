import type { EventPhase } from '@redirect/shared';

export type CrewScreen =
  | 'now' | 'tasks' | 'map' | 'alerts' | 'info' | 'team'
  | 'exit-gate' | 'cleanup' | 'cleanup-team' | 'recap'
  | 'report';

export const CREW_SCREENS: Record<CrewScreen, { title: string; emoji: string; ownHeader?: boolean }> = {
  now: { title: 'Now', emoji: '⚡', ownHeader: true },
  tasks: { title: 'Tasks', emoji: '✅', ownHeader: true },
  map: { title: 'Map', emoji: '🗺️' },
  alerts: { title: 'Alerts', emoji: '📣' },
  info: { title: 'Info', emoji: 'ℹ️' },
  team: { title: 'Team', emoji: '👥' },
  'exit-gate': { title: 'Gate', emoji: '🚪' },
  cleanup: { title: 'Cleanup', emoji: '🧹' },
  'cleanup-team': { title: 'Zones', emoji: '🗂️' },
  recap: { title: 'Recap', emoji: '🎉', ownHeader: true },
  report: { title: 'Report incident', emoji: '🚨' },
};

type Who = { phase: EventPhase; isLead: boolean; atExitPost: boolean };

/** The dashboard no longer sets 'exit' (exits run during the whole live phase); treat a stray 'exit' as 'live'. */
export function crewPhase(phase: EventPhase): Exclude<EventPhase, 'exit'> {
  return phase === 'exit' ? 'live' : phase;
}

/** Tabs shown in the tab bar, in order; the first one is where a phase change lands. Others stay reachable by link. */
export function crewTabsFor({ phase, isLead, atExitPost }: Who): CrewScreen[] {
  const lead = (screens: CrewScreen[]) => (isLead ? screens : []);
  switch (crewPhase(phase)) {
    case 'cleanup':
      return ['cleanup', ...lead(['cleanup-team']), 'now', 'map', 'alerts', 'info'];
    case 'ended':
      return ['recap', 'now', 'alerts', 'info'];
    default:
      // live: exit-gate staff get the gate as first tab (exits run during the whole live phase).
      return [...(atExitPost ? (['exit-gate'] as const) : []), 'now', 'tasks', 'map', 'alerts', 'info', ...lead(['team'])];
  }
}
