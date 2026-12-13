'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Radio } from 'lucide-react';
import type { Event, Role } from '@redirect/shared';
import { USE_MOCKS } from '@/lib/api';
import { useSession } from '@/lib/session';
import { PhaseBadge, PhaseSwitcher } from './PhaseSwitcher';

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function Topbar({ event, role }: { event: Event; role: Role }) {
  const now = useClock();
  const router = useRouter();
  const { user, signOut } = useSession();

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b-[1.5px] border-line/50 bg-night/85 px-6 backdrop-blur-sm lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <span className="relative flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-neon opacity-60" />
          <span className="relative inline-flex size-3 rounded-full bg-neon" />
        </span>
        <h1 className="font-display truncate text-3xl text-ink">{event.name}</h1>
        {USE_MOCKS && (
          <span className="rounded-full bg-warn/10 px-2 py-0.5 text-xs font-medium text-warn ring-1 ring-inset ring-warn/40" title="NEXT_PUBLIC_USE_MOCKS=true">
            Mock data
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-5">
        {role === 'organizer' ? <PhaseSwitcher event={event} /> : <PhaseBadge phase={event.phase} />}
        <div className="hidden items-center gap-2 text-magenta lg:flex">
          <Radio className="size-4" aria-hidden />
          <span className="font-display neon-text text-3xl tabular-nums">{now ? now.toLocaleTimeString('en-GB') : '--:--:--'}</span>
        </div>
        <div className="flex items-center gap-2 border-l-[1.5px] border-line/50 pl-5">
          <span className="grid size-8 place-items-center rounded-full bg-magenta text-sm font-black uppercase">{user?.email?.[0] ?? '?'}</span>
          <span className="hidden max-w-44 truncate text-sm text-muted xl:block">{user?.email}</span>
          <button
            onClick={async () => {
              await signOut();
              router.replace('/login');
            }}
            className="rounded-md p-1.5 text-dim transition-colors hover:bg-white/[0.06] hover:text-ink"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
