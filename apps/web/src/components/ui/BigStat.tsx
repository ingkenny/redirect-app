/** Big neon number with a small label under it (page headers). */
export function BigStat({ value, label, color }: { value: number | string; label: string; color: string }) {
  return (
    <div>
      <p className="font-display text-5xl leading-none tabular-nums" style={{ color, textShadow: `0 0 18px ${color}80` }}>
        {value}
      </p>
      <p className="mt-1 text-xs tracking-wider text-dim uppercase">{label}</p>
    </div>
  );
}
