/** Big number with a small label under it (page headers). */
export function BigStat({ value, label, color }: { value: number | string; label: string; color: string }) {
  return (
    <div>
      <p className="font-display text-5xl tabular-nums" style={{ color, textShadow: `0 0 18px ${color}80` }}>
        {value}
      </p>
      <p className="mt-2 text-[11px] font-bold tracking-[0.12em] text-dim uppercase">{label}</p>
    </div>
  );
}
