'use client';
import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, History, ScanLine, XCircle } from 'lucide-react';
import { isRedirectApiError, type RedeemedOffer } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { clock, errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { normalizeCode, useMyOffers, useSellerStands } from '@/lib/seller';
import { CouponCard } from '@/components/offers/CouponCard';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';

type Result = { ok: true; redeemed: RedeemedOffer } | { ok: false; code: string; title: string; text: string };

/** Clear words for the till, by api error code. */
function failure(e: unknown, code: string): Result {
  const kind = isRedirectApiError(e) ? e.code : 'unknown';
  if (kind === 'not_found') return { ok: false, code, title: 'Unknown code', text: 'No coupon has this code. Ask the fan to open the coupon again and check the letters.' };
  if (kind === 'forbidden') return { ok: false, code, title: 'Another stand', text: 'This coupon belongs to another stand. Send the fan there.' };
  if (kind === 'invalid_input') return { ok: false, code, title: 'Already used', text: 'This coupon was already used. Each coupon works once.' };
  return { ok: false, code, title: 'Could not check the code', text: errorMessage(e) };
}

export default function RedeemPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [log, setLog] = useState<RedeemedOffer[]>([]);
  const stands = useSellerStands().data ?? [];
  useMyOffers(); // warm the cache for the stand names on the result card

  const code = normalizeCode(raw);
  const valid = /^[A-Z0-9]{6}$/.test(code);

  const redeem = useMutation({
    mutationFn: (c: string) => api.offers.redeemByCode(event.id, c),
    onSuccess: (r) => {
      setResult({ ok: true, redeemed: r });
      setLog((l) => [r, ...l].slice(0, 20));
      setRaw('');
      qc.invalidateQueries({ queryKey: keys.offerStats(event.id) });
      inputRef.current?.focus();
    },
    onError: (e, c) => {
      setResult(failure(e, c));
      inputRef.current?.select();
    },
  });

  const standName = (activationId: string) => stands.find((s) => s.id === activationId)?.brand ?? 'Your stand';

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Till" title="Redeem" subtitle="Type the 6-character code from the fan's coupon screen. Spaces and small letters are fine." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="p-6">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (valid) redeem.mutate(code);
              }}
            >
              <label className="block text-xs font-bold tracking-wider text-muted uppercase" htmlFor="coupon-code">
                Coupon code
              </label>
              <input
                id="coupon-code"
                ref={inputRef}
                autoFocus
                autoComplete="off"
                spellCheck={false}
                value={raw}
                maxLength={12}
                onChange={(e) => {
                  setRaw(e.target.value);
                  setResult(null);
                }}
                placeholder="AB3K9P"
                className="font-display w-full rounded-2xl border-2 border-line bg-night px-6 py-4 text-center text-6xl tracking-[0.3em] text-neon uppercase placeholder:text-dim/40 focus:border-neon focus:outline-none"
              />
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-dim tabular-nums">{code.length}/6</p>
                <Button type="submit" variant="primary" size="lg" loading={redeem.isPending} disabled={!valid}>
                  <ScanLine className="size-5" /> Redeem
                </Button>
              </div>
            </form>
          </Card>

          {result &&
            (result.ok ? (
              <Card className="space-y-4 p-6 ring-2 ring-ok/60">
                <p className="flex items-center gap-2 text-lg font-bold text-ok">
                  <CheckCircle2 className="size-6" /> Coupon used · give the fan their {result.redeemed.offer.value_label}
                </p>
                <CouponCard offer={result.redeemed.offer} stand={standName(result.redeemed.offer.activation_id)} />
                <p className="text-xs text-dim">
                  Code {result.redeemed.claim.code} · used at {clock(result.redeemed.claim.redeemed_at ?? new Date().toISOString())}
                </p>
              </Card>
            ) : (
              <Card className="p-6 ring-2 ring-bad/60">
                <p className="flex items-center gap-2 text-lg font-bold text-bad">
                  <XCircle className="size-6" /> {result.title}
                </p>
                <p className="mt-1 text-sm text-muted">{result.text}</p>
                <p className="mt-2 text-xs text-dim">Code {result.code}</p>
              </Card>
            ))}
        </div>

        <Card className="h-fit">
          <CardHeader title="Used here" subtitle="This session, newest first" icon={<History className="size-4" />} />
          <ul className="space-y-2 px-6 pb-6">
            {log.map((r) => (
              <li key={r.claim.id} className="flex items-center gap-3 rounded-xl bg-night/60 px-4 py-3 ring-1 ring-line/50">
                <span className="font-display w-20 text-2xl text-magenta">{r.offer.value_label}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{r.offer.title}</span>
                <span className="font-mono text-xs text-dim">{r.claim.code}</span>
                <span className="text-xs text-dim tabular-nums">{clock(r.claim.redeemed_at ?? new Date().toISOString())}</span>
              </li>
            ))}
            {!log.length && <li className="text-sm text-dim">Codes you redeem show up here.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
