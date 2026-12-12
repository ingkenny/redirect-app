import type { AlertPriority } from '@redirect/shared';

/** Link to the Alerts page with the composer prefilled (see alerts/page.tsx). */
export function alertLink(
  slug: string,
  draft: { title: string; body: string; priority?: AlertPriority; isPublic?: boolean },
): string {
  const q = new URLSearchParams({ title: draft.title, body: draft.body, priority: draft.priority ?? 'info' });
  if (draft.isPublic) q.set('public', '1');
  return `/events/${slug}/alerts?${q.toString()}`;
}
