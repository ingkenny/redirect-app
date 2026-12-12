import type { CleanupKind, EventPhase } from '@redirect/shared';

/** Setup (before the festival) and cleanup (after it) share the same zone screens; the phase picks the kind. */
export function zoneKindFor(phase: EventPhase): CleanupKind {
  return phase === 'setup' ? 'setup' : 'cleanup';
}

export const ZONE_TEXT: Record<
  CleanupKind,
  { tab: string; title: string; done: string; doneWaiting: string; teamDone: string; emoji: string; noun: string }
> = {
  setup: {
    tab: 'Setup',
    title: 'Setup zone',
    done: 'Zone ready',
    doneWaiting: 'Zone ready. Waiting for your lead to verify.',
    teamDone: 'of zones ready',
    emoji: '🛠️',
    noun: 'setup',
  },
  cleanup: {
    tab: 'Cleanup',
    title: 'Cleanup zone',
    done: 'Zone clean',
    doneWaiting: 'Zone clean. Waiting for your lead to verify.',
    teamDone: 'of zones clean',
    emoji: '🧹',
    noun: 'cleanup',
  },
};
