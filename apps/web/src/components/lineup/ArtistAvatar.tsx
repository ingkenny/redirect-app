import type { Artist } from '@redirect/shared';

function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/);
  return (words.length > 1 ? words[0]![0]! + words[1]![0]! : name.slice(0, 2)).toUpperCase();
}

/** Artist photo, or initials on the stage color when there is none (the mock line-up has no photos). */
export function ArtistAvatar({ artist, color, size = 44 }: { artist: Artist | undefined; color: string; size?: number }) {
  const name = artist?.name ?? '?';
  if (artist?.image_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={artist.image_url} alt="" className="shrink-0 rounded-2xl object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="font-display flex shrink-0 items-center justify-center rounded-2xl text-night"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, ${color}, #FFFFFF 160%)` }}
    >
      {initials(name)}
    </span>
  );
}
