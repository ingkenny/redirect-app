import type { IncidentCategory } from '@redirect/shared';

export const CATEGORY_LABELS: Record<IncidentCategory, { label: string; emoji: string }> = {
  medical: { label: 'Medical', emoji: '🩺' },
  security: { label: 'Security', emoji: '🛡️' },
  crowd: { label: 'Crowd', emoji: '👥' },
  technical: { label: 'Technical', emoji: '🔧' },
  lost_found: { label: 'Lost & found', emoji: '🎒' },
  cleanliness: { label: 'Cleanliness', emoji: '🧹' },
  other: { label: 'Other', emoji: '❓' },
};
