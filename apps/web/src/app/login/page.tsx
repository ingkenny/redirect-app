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
    <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border border-line/70 bg-panel/90 p-8 shadow-2xl shadow-black/50 backdrop-blur">
      <div>
        <h2 className="text-2xl font-bold">Sign in</h2>
        <p className="mt-1 text-sm text-dim">Organizer dashboard. Crew and fans use the mobile app.</p>
      </div>
      <Field label="Email">
        <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>}
      <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
        Open dashboard <ArrowRight className="size-4" />
      </Button>
      <p className="text-xs text-dim">
        Demo account: <code className="text-muted">{DEMO_ORGANIZER}</code>
        {USE_MOCKS ? ' (mock mode: any password works).' : ' with the shared demo password.'}
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden p-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#6A2BD955,transparent_55%),radial-gradient(ellipse_at_bottom_right,#FF2BD640,transparent_50%),radial-gradient(ellipse_at_bottom_left,#1EC8FF30,transparent_45%)]" />
      <div className="relative grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
        <div className="space-y-5">
          <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-magenta to-violet text-2xl font-black">R</span>
          <h1 className="text-5xl leading-[1.05] font-black tracking-tight">
            Run the festival
            <br />
            <span className="bg-gradient-to-r from-neon via-sea to-magenta bg-clip-text text-transparent">from one screen.</span>
          </h1>
          <p className="max-w-md text-lg text-muted">
            Posts, shifts, incidents with AI triage, targeted alerts and the end of the night, live on every crew and fan phone.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
