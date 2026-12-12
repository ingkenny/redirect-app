'use client';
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

  return (
    <nav aria-label="Dashboard" className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r-[1.5px] border-line/50 bg-night/55 backdrop-blur">
      <Link href={base} className="block px-6 pt-6 pb-4">
        <span className="font-display neon-text block text-4xl">Redirect</span>
        <span className="mt-1.5 block text-[11px] font-bold tracking-[0.25em] text-magenta uppercase">{ROLE_LABEL[role] ?? 'Crew'}</span>
      </Link>
      <div aria-hidden className="bg-sunset mx-6 mb-5 h-1 rounded-full" />
      <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="tri font-display px-3 pb-2 text-base text-ink/90">{g.title}</p>
            <ul className="space-y-1">
              {g.items.map(({ href, label, icon: Icon, phase: itemPhase }) => {
                const to = `${base}${href}`;
                const active = href === '' ? pathname === base : pathname.startsWith(to);
                const hot = itemPhase === (phase === 'exit' ? 'live' : phase);
                return (
                  <li key={href}>
                    <Link
                      href={to}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        active ? 'bg-neon text-night shadow-[0_0_20px_-6px] shadow-neon' : 'text-muted hover:bg-raised/70 hover:text-ink'
                      }`}
                    >
                      <Icon className="size-4" aria-hidden />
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
        ))}
      </div>
    </nav>
  );
}
