import type { EventPhase } from '@redirect/shared';

export type CrewScreen =
  | 'now' | 'tasks' | 'map' | 'alerts' | 'info' | 'team'
  | 'exit-gate' | 'cleanup' | 'cleanup-team' | 'recap'
  | 'report' | 'assistant';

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
  assistant: { title: 'Assistant', emoji: '💬' },
};

type Who = { phase: EventPhase; isLead: boolean; atExitPost: boolean };

/** Tabs shown in the tab bar, in order; the first one is where a phase change lands. Others stay reachable by link. */
export function crewTabsFor({ phase, isLead, atExitPost }: Who): CrewScreen[] {
  const lead = (screens: CrewScreen[]) => (isLead ? screens : []);
  switch (phase) {
    case 'exit':
      return [...(atExitPost ? (['exit-gate'] as const) : []), 'now', 'map', 'alerts', 'info', ...lead(['team'])];
    case 'cleanup':
      return ['cleanup', ...lead(['cleanup-team']), 'now', 'map', 'alerts', 'info'];
    case 'ended':
      return ['recap', 'now', 'alerts', 'info'];
    default:
      return ['now', 'tasks', 'map', 'alerts', 'info', ...lead(['team'])];
  }
}
