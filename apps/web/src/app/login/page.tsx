'use client';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { DEFAULT_EVENT_SLUG, USE_MOCKS } from '@/lib/config';
import { errorMessage } from '@/lib/format';
import { useSession } from '@/lib/session';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

const DEMO_ORGANIZER = 'organizer@redirect.demo';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || `/events/${DEFAULT_EVENT_SLUG}`;
  const { user, ready, signIn } = useSession();
  const [email, setEmail] = useState(USE_MOCKS ? DEMO_ORGANIZER : '');
  const [password, setPassword] = useState(USE_MOCKS ? 'demo' : '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, router, next]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      router.replace(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="poster-panel static-panel mx-auto w-full max-w-sm space-y-5 overflow-hidden rounded-2xl p-8 pt-0">
      <div aria-hidden className="bg-sunset -mx-8 mb-6 h-1" />
      <div>
        <h2 className="font-display text-5xl">Sign in</h2>
        <p className="mt-1 text-sm text-dim">For organizers, team leads, staff and sellers. Volunteers and fans use the mobile app.</p>
      </div>
      <Field label="Email">
        <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad ring-1 ring-bad/40">{error}</p>}
      <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
        Open dashboard <ArrowRight className="size-4" />
      </Button>
      <p className="text-xs text-dim">
        Demo accounts: <code className="text-muted">{DEMO_ORGANIZER}</code>, <code className="text-muted">lead@redirect.demo</code>, <code className="text-muted">staff@redirect.demo</code>, <code className="text-muted">seller@redirect.demo</code>
        {USE_MOCKS ? ' (mock mode: any password works).' : ' with the shared demo password.'}
      </p>
    </form>
  );
}

// Line-up poster, but the headliners are the dashboard's features.
const HEADLINERS = [['Posts', 'Shifts'], ['Incidents'], ['Alerts', 'Exits', 'Recap']];

function Sep() {
  return (
    <span
      aria-hidden
      className="inline-block align-middle"
      style={{ margin: '0 0.28em 0 0.32em', borderTop: '0.15em solid transparent', borderBottom: '0.15em solid transparent', borderLeft: '0.23em solid #FF2BD6' }}
    />
  );
}

export default function LoginPage() {
  return (
    <div className="relative min-h-screen overflow-hidden px-6 py-8 lg:px-12">
      {/* Magenta stage-light wedge behind the line-up, like the poster backdrop. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[70vh] w-[90vw] -translate-x-1/2 opacity-35 blur-2xl"
        style={{ background: 'linear-gradient(180deg, #FF2BD6, transparent 75%)', clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
      />
      <div className="relative flex items-start justify-between">
        <p className="font-display neon-text text-2xl leading-tight">
          Echo Fields
          <br />
          2026
        </p>
        <p className="font-display neon-text text-right text-2xl leading-tight">
          Organizer
          <br />
          HQ
        </p>
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.3fr_1fr]" style={{ minHeight: 'calc(100vh - 9rem)' }}>
        <div className="text-center lg:text-left">
          <p className="font-display mb-3 text-2xl text-ink">Redirect presents</p>
          <h1 className="font-display neon-text leading-[1.02]" style={{ fontSize: "clamp(2.75rem, 5vw, 4.75rem)" }}>
            {HEADLINERS.map((row, i) => (
              <span key={i} className="block whitespace-nowrap">
                {row.map((word, j) => (
                  <span key={word}>
                    {j > 0 && <Sep />}
                    {word}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className="font-display mt-3 text-2xl text-ink">&amp; AI triage, cleanup and more</p>
          <p className="mt-6 max-w-lg text-base text-muted lg:max-w-md">
            One screen to run the festival: everything you change here shows up live on every crew and fan phone.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
