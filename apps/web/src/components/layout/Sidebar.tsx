'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BellRing,
  CalendarClock,
  DoorOpen,
  Film,
  Info,
  ListChecks,
  Map,
  Music,
  Siren,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { EventPhase } from '@redirect/shared';

type Item = { href: string; label: string; icon: LucideIcon; phase?: EventPhase };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Operate',
    items: [
      { href: '', label: 'Live ops', icon: Activity },
      { href: '/incidents', label: 'Incidents', icon: Siren },
      { href: '/alerts', label: 'Alerts', icon: BellRing },
    ],
  },
  {
    title: 'Set up',
    items: [
      { href: '/map', label: 'Map', icon: Map },
      { href: '/teams', label: 'Teams', icon: Users },
      { href: '/invites', label: 'Invites', icon: Ticket },
      { href: '/shifts', label: 'Shifts', icon: CalendarClock },
      { href: '/tasks', label: 'Tasks', icon: ListChecks },
    ],
  },
  {
    title: 'Fans',
    items: [
      { href: '/lineup', label: 'Line-up', icon: Music },
      { href: '/activations', label: 'Activations', icon: Sparkles },
      { href: '/info', label: 'Info', icon: Info },
    ],
  },
  {
    title: 'End of night',
    items: [
      { href: '/exits', label: 'Exits', icon: DoorOpen, phase: 'exit' },
      { href: '/cleanup', label: 'Cleanup', icon: Trash2, phase: 'cleanup' },
      { href: '/recap', label: 'Recap', icon: Film, phase: 'ended' },
    ],
  },
];

export function Sidebar({ slug, phase, openIncidents }: { slug: string; phase: EventPhase; openIncidents?: number }) {
  const pathname = usePathname();
  const base = `/events/${slug}`;

  return (
    <nav aria-label="Dashboard" className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line/60 bg-panel/60">
      <Link href={base} className="flex items-center gap-2.5 px-5 py-5">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-magenta to-violet text-lg font-black">R</span>
        <span>
          <span className="block text-lg leading-none font-bold tracking-tight">Redirect</span>
          <span className="text-[11px] tracking-[0.2em] text-dim uppercase">Organizer</span>
        </span>
      </Link>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.18em] text-dim uppercase">{g.title}</p>
            <ul className="space-y-0.5">
              {g.items.map(({ href, label, icon: Icon, phase: itemPhase }) => {
                const to = `${base}${href}`;
                const active = href === '' ? pathname === base : pathname.startsWith(to);
                const hot = itemPhase === phase;
                return (
                  <li key={href}>
                    <Link
                      href={to}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active ? 'bg-raised font-semibold text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink'
                      }`}
                    >
                      <Icon className={`size-4 ${active ? 'text-neon' : ''}`} aria-hidden />
                      <span className="flex-1">{label}</span>
                      {href === '/incidents' && !!openIncidents && (
                        <span className="rounded-full bg-bad px-1.5 text-xs font-bold text-night tabular-nums">{openIncidents}</span>
                      )}
                      {hot && <span className="size-2 rounded-full bg-neon shadow-[0_0_8px] shadow-neon" title="Current phase" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
