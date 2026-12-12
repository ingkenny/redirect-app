import type { AlertPriority } from '@redirect/shared';
import { AlertTriangle, Bell, Info } from 'lucide-react';

const STYLE: Record<AlertPriority, { color: string; label: string; icon: typeof Info }> = {
  info: { color: '#4FC3FF', label: 'Info', icon: Info },
  warning: { color: '#FFC53D', label: 'Warning', icon: Bell },
  critical: { color: '#FF5A6E', label: 'Critical', icon: AlertTriangle },
};

/** What the alert looks like on a phone: a banner, or the full-screen takeover for critical. */
export function AlertPreview({ title, body, priority, audience }: { title: string; body: string; priority: AlertPriority; audience: string }) {
  const s = STYLE[priority];
  const Icon = s.icon;
  const t = title.trim() || 'Your title';
  const b = body.trim() || 'Your message shows here.';

  return (
    <div className="mx-auto w-[260px]">
      <div className="relative aspect-[9/19] overflow-hidden rounded-[2.4rem] border-[6px] border-[#2a1760] bg-night shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]">
        <div aria-hidden className="absolute top-2 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        {priority === 'critical' ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center" style={{ background: `radial-gradient(circle at 50% 35%, ${s.color}, #5a0a1e 75%)` }}>
            <span className="grid size-16 place-items-center rounded-full bg-white/15 ring-4 ring-white/30">
              <Icon className="size-8 text-white" />
            </span>
            <p className="font-display text-3xl leading-none text-white">{t}</p>
            <p className="text-sm text-white/90">{b}</p>
            <span className="mt-2 rounded-full bg-white px-5 py-2 text-xs font-black tracking-wider text-[#5a0a1e] uppercase">Got it</span>
          </div>
        ) : (
          <div className="h-full bg-[radial-gradient(ellipse_at_top,#6A2BD955,transparent_60%)] p-3 pt-10">
            <div className="rounded-2xl bg-panel/95 p-3 ring-1 ring-line" style={{ borderLeft: `4px solid ${s.color}` }}>
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase" style={{ color: s.color }}>
                <Icon className="size-3" /> Redirect · {s.label}
              </p>
              <p className="mt-1 text-sm font-bold text-ink">{t}</p>
              <p className="mt-0.5 line-clamp-4 text-xs text-muted">{b}</p>
            </div>
            <div className="mt-3 space-y-2 opacity-40">
              <div className="h-14 rounded-2xl bg-raised" />
              <div className="h-14 rounded-2xl bg-raised" />
            </div>
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-dim">
        Goes to <span className="font-semibold text-muted">{audience}</span>
      </p>
    </div>
  );
}
