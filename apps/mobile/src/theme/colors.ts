// Festival identity: Black Sea beach at night, neon headlines, sunset gradients.

export const colors = {
  // Night ground
  bg: '#0B0620',
  surface: '#160C30',
  surfaceRaised: '#22134A',
  border: '#3A2466',
  // Text
  text: '#FFFFFF',
  textMuted: '#C9B8F0',
  textDim: '#9583C4',
  // Brand
  primary: '#39FF14', // neon green headline color
  primaryPressed: '#2BD10E',
  onPrimary: '#0B0620',
  accent: '#FF2BD6', // hot magenta: separators, bullets, active, favorite
  accentPressed: '#D61FB3',
  onAccent: '#FFFFFF',
  // Scene
  violet: '#6A2BD9',
  pink: '#E83FD0',
  orange: '#FF8A3D',
  yellow: '#FFD23D',
  sea: '#1EC8FF',
  seaDeep: '#0A5C9E',
  sand: '#F2C46D',
  palm: '#120828',
  // Status (all readable on bg/surface)
  info: '#4FC3FF',
  success: '#2EF59A',
  warning: '#FFC53D',
  critical: '#FF5A6E',
  neutral: '#A99BD1',
  overlay: 'rgba(5,2,16,0.7)',
  // Map
  mapGround: '#140A2E',
  mapGrid: '#24154A',
} as const;

export type ColorName = keyof typeof colors;

/** Gradient stop tuples, ready for expo-linear-gradient `colors`. */
export const gradients = {
  sunset: [colors.violet, colors.pink, colors.orange, colors.yellow],
  night: ['#0B0620', '#2A0E5C'],
  sea: [colors.sea, colors.seaDeep],
  neon: [colors.accent, colors.violet],
} as const satisfies Record<string, readonly [string, string, ...string[]]>;

export type GradientName = keyof typeof gradients;

export type Tone = 'neutral' | 'info' | 'warning' | 'critical' | 'success';

export const toneColor: Record<Tone, string> = {
  neutral: colors.neutral,
  info: colors.info,
  warning: colors.warning,
  critical: colors.critical,
  success: colors.success,
};

export type QueueLevel = 'low' | 'medium' | 'high';

export const queueColor: Record<QueueLevel, string> = {
  low: colors.success,
  medium: colors.warning,
  high: colors.critical,
};

/** Adds alpha (0..1) to a #RRGGBB color. Returns rgba(). */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r},${g},${b},${a})`;
}
