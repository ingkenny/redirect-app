import type { CleanupStatus } from '@redirect/shared';

import type { Tone } from '@/theme';

export const cleanupStatusLabel: Record<CleanupStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Clean',
  verified: 'Verified',
};

export const cleanupStatusTone: Record<CleanupStatus, Tone> = {
  todo: 'neutral',
  in_progress: 'info',
  done: 'warning',
  verified: 'success',
};
