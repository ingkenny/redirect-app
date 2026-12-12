export function CoverageCard({ covered, required }: { covered: number; required: number }) {
  const pct = required ? Math.round((covered / required) * 100) : 0;
  const tone = pct >= 90 ? 'text-emerald-400' : pct >= 60 ? 'text-amber-400' : 'text-red-400';
  return (
    <section className="rounded-xl border border-zinc-800 p-6">
      <h2 className="text-sm text-zinc-400">Posts covered right now</h2>
      <p className={`mt-2 text-7xl font-semibold tabular-nums ${tone}`}>
        {covered}
        <span className="text-3xl text-zinc-500"> / {required}</span>
      </p>
      <div
        className="mt-4 h-2 rounded bg-zinc-800"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-2 rounded bg-current" style={{ width: `${pct}%` }} />
      </div>
    </section>
  );
}
