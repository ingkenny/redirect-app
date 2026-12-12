'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ALERT_PRIORITIES, type AlertPriority } from '@redirect/shared';
import { PageHeader } from '@/components/ui/PageHeader';
import { AlertComposer, EMPTY_DRAFT, type AlertDraft } from '@/components/alerts/AlertComposer';
import { AlertHistory } from '@/components/alerts/AlertHistory';

/**
 * Other pages can open a prefilled alert, e.g. the exits page:
 * /alerts?title=Use%20Exit%20B&body=...&priority=warning&public=1
 */
function draftFromParams(params: URLSearchParams): AlertDraft {
  const priority = params.get('priority');
  return {
    title: params.get('title') ?? '',
    body: params.get('body') ?? '',
    priority: ALERT_PRIORITIES.includes(priority as AlertPriority) ? (priority as AlertPriority) : EMPTY_DRAFT.priority,
    audience: params.get('public') === '1' ? { is_public: true } : {},
  };
}

function AlertsContent() {
  const params = useSearchParams();
  // Remount the composer when the prefill changes.
  return <AlertComposer key={params.toString()} initial={draftFromParams(params)} />;
}

export default function AlertsPage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Broadcast" title="Alerts" subtitle="Target roles, teams, zones on the map, or every fan." />
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Suspense>
          <AlertsContent />
        </Suspense>
        <AlertHistory />
      </div>
    </div>
  );
}
