'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BellRing,
  Bus,
  CalendarClock,
  ClipboardCheck,
  DoorOpen,
  Film,
  Hammer,
  Info,
  ListChecks,
  Map,
  Music,
  ScanLine,
  Siren,
  Sparkles,
  Ticket,
  TicketPercent,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { EventPhase, Role } from '@redirect/shared';

type Item = { href: string; label: string; icon: LucideIcon; phase?: EventPhase };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Operate',
    items: [
      { href: '/setup', label: 'Setup', icon: Hammer, phase: 'setup' },
      { href: '', label: 'Live ops', icon: Activity, phase: 'live' },
      { href: '/checkins', label: 'Check-ins', icon: UserCheck },
      { href: '/incidents', label: 'Incidents', icon: Siren },
      { href: '/alerts', label: 'Alerts', icon: BellRing },
      // Exits run all through the Live phase: people leave at different times.
      { href: '/exits', label: 'Exits', icon: DoorOpen },
    ],
  },
  {
    title: 'Plan',
    items: [
      { href: '/map', label: 'Map', icon: Map },
      { href: '/teams', label: 'Teams', icon: Users },
      { href: '/accounts', label: 'Accounts', icon: UserPlus },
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
      { href: '/transport', label: 'Shuttles', icon: Bus },
      { href: '/info', label: 'Info', icon: Info },
    ],
  },
  {
    title: 'End of night',
    items: [
      { href: '/cleanup', label: 'Cleanup', icon: Trash2, phase: 'cleanup' },
      { href: '/recap', label: 'Recap', icon: Film, phase: 'ended' },
    ],
  },
];

/** Leads and staff: their own shift, tasks and incidents; leads also see their team. */
function crewGroups(role: Role): { title: string; items: Item[] }[] {
  return [
    {
      title: 'My work',
      items: [
        { href: '', label: 'My shift', icon: ClipboardCheck },
        { href: '/tasks', label: 'Tasks', icon: ListChecks },
        ...(role === 'lead' ? [{ href: '/team', label: 'My team', icon: Users }] : []),
        { href: '/incidents', label: 'Incidents', icon: Siren },
      ],
    },
    {
      title: 'Festival',
      items: [
        { href: '/alerts', label: 'Alerts', icon: BellRing },
        { href: '/exits', label: 'Exits', icon: DoorOpen },
        { href: '/map', label: 'Map & info', icon: Map },
      ],
    },
  ];
}

const ROLE_LABEL: Partial<Record<Role, string>> = { organizer: 'Organizer HQ', lead: 'Team lead', staff: 'Crew HQ', seller: 'Seller HQ' };

/** Sellers: the coupons of their stands and the till (redeem codes). */
const SELLER_GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'My stand',
    items: [
      { href: '', label: 'Offers', icon: TicketPercent },
      { href: '/redeem', label: 'Redeem', icon: ScanLine },
    ],
  },
];

const COLLAPSED_KEY = 'redirect:sidebar-collapsed';

export function Sidebar({
  slug,
  phase,
  role,
  openIncidents,
}: {
  slug: string;
  phase: EventPhase;
  role: Role;
  openIncidents?: number;
}) {
  const pathname = usePathname();
  const organizer = role === 'organizer';
  const base = organizer ? `/events/${slug}` : role === 'seller' ? `/events/${slug}/seller` : `/events/${slug}/crew`;
  const groups = organizer ? GROUPS : role === 'seller' ? SELLER_GROUPS : crewGroups(role);
  const isActive = (href: string) => (href === '' ? pathname === base : pathname.startsWith(`${base}${href}`));

  // Collapsed groups are remembered in this browser.
  const [collapsed, setCollapsed] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]');
      return Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const toggle = (title: string) =>
    setCollapsed((list) => {
      const next = list.includes(title) ? list.filter((t) => t !== title) : [...list, title];
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
      return next;
    });

  return (
    <nav aria-label="Dashboard" className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r-[1.5px] border-line/50 bg-night/80">
      <Link href={base} className="group block px-6 pt-6 pb-4">
        <span className="font-display neon-text block text-4xl">
          Redirect
        </span>
        <span className="mt-2 block text-[11px] font-bold tracking-[0.25em] text-magenta uppercase">{ROLE_LABEL[role] ?? 'Crew'}</span>
      </Link>
      <div aria-hidden className="bg-sunset mx-6 mb-5 h-1 rounded-full" />
      <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {groups.map((g) => {
          const open = !collapsed.includes(g.title);
          const hasActive = g.items.some(({ href }) => isActive(href));
          const listId = `nav-${g.title.toLowerCase().replace(/\s+/g, '-')}`;
          return (
            <div key={g.title}>
              <button
                type="button"
                onClick={() => toggle(g.title)}
                aria-expanded={open}
                aria-controls={listId}
                className="group/head flex w-full items-center gap-2 rounded-lg px-3 pb-2 text-left focus-visible:outline-2 focus-visible:outline-magenta"
              >
                <span
                  className={`tri tri-toggle font-title flex-1 text-base transition-colors ${!open && hasActive ? 'text-neon' : 'text-ink/90 group-hover/head:text-ink'}`}
                >
                  {g.title}
                </span>
                <span className={`text-xs font-semibold text-dim tabular-nums transition-opacity duration-300 ${open ? 'opacity-0' : 'opacity-100'}`}>
                  {g.items.length}
                </span>
              </button>
              {/* Rows animate between 0fr and 1fr, so the list slides open at its natural height. */}
              <div
                id={listId}
                inert={!open}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-snap ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <ul className="space-y-1 px-1 py-1">
                    {g.items.map(({ href, label, icon: Icon, phase: itemPhase }) => {
                      const to = `${base}${href}`;
                      const active = isActive(href);
                      const hot = itemPhase === (phase === 'exit' ? 'live' : phase);
                      return (
                        <li key={href}>
                          <Link
                            href={to}
                            aria-current={active ? 'page' : undefined}
                            className={`group/item relative flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold transition-[background-color,color,transform] duration-200 ${
                              active ? 'bg-neon text-night shadow-[0_0_20px_-6px] shadow-neon' : 'text-muted hover:translate-x-0.5 hover:bg-raised/70 hover:text-ink'
                            }`}
                          >
                            <Icon className={`size-4 transition-colors ${active ? 'text-night' : 'text-dim group-hover/item:text-ink'}`} aria-hidden />
                            <span className="flex-1">{label}</span>
                            {href === '/incidents' && !!openIncidents && (
                              <span className="rounded-full bg-bad px-2 text-xs font-black text-night tabular-nums">{openIncidents}</span>
                            )}
                            {hot && (
                              <span
                                className={`size-2 rounded-full ${active ? 'bg-night' : 'bg-neon shadow-[0_0_8px] shadow-neon'}`}
                                title="Current phase"
                              />
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
