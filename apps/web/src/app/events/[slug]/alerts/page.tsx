'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { TriangleAlert } from 'lucide-react';
import { ALERT_PRIORITIES, type AlertPriority } from '@redirect/shared';
import { USE_MOCKS } from '@/lib/config';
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
      {USE_MOCKS && (
        // Mock data lives in this browser only: nothing sent here can reach a phone.
        <div role="status" className="flex items-start gap-3 rounded-2xl border-[1.5px] border-warn/60 bg-warn/10 px-5 py-4 text-sm">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden />
          <p className="text-muted">
            <b className="text-warn">Mock mode: alerts stay in this browser.</b> Phones never receive them. Connect the dashboard to Supabase (set{' '}
            <code className="font-mono text-ink">NEXT_PUBLIC_USE_MOCKS=false</code> and the Supabase URL and key) to reach the crew and fan apps.
          </p>
        </div>
      )}
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Suspense>
          <AlertsContent />
        </Suspense>
        <AlertHistory />
      </div>
    </div>
  );
}
