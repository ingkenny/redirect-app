/** Round initials badge for a person (no profile photos in the contract). */
export function Initials({ name, color = '#A99BD1', size = 32 }: { name: string; color?: string; size?: number }) {
  const parts = name.replace(/^(dr|mr|mrs|ms)\.?\s+/i, '').trim().split(/\s+/);
  const text = ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase();
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-night"
      style={{ width: size, height: size, fontSize: size * 0.38, background: color }}
    >
      {text}
    </span>
  );
}
