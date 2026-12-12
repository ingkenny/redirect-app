// Geometry of the original beach venue scene (Costinesti, sea on the right), in relative coords 0..1.
// Pure data + path builders with no imports, so the same numbers drive VenueGround.tsx (in-app)
// and assets/fan/venue-map.svg (exported to PNG for the real backend). Keep in sync with shared mocks/map.ts.

export const SCENE = {
  width: 1600,
  height: 1000,
  road: { x1: 0.022, x2: 0.064 },
  fenceX: 0.145,
  sandX: 0.79,
  seaX: 0.88,
  carParks: [
    { x1: 0.074, y1: 0.1, x2: 0.132, y2: 0.44, label: 'P1' },
    { x1: 0.074, y1: 0.54, x2: 0.132, y2: 0.8, label: 'P2' },
  ],
  dropOff: { x1: 0.074, y1: 0.84, x2: 0.132, y2: 0.96 },
  camping: { x1: 0.19, y1: 0.63, x2: 0.39, y2: 0.92 },
  palms: [
    [0.82, 0.12, 3.6], [0.83, 0.34, 3.2], [0.84, 0.53, 3.8], [0.86, 0.9, 3.4],
    [0.19, 0.1, 2.6], [0.35, 0.3, 2.8], [0.6, 0.6, 2.4], [0.41, 0.6, 2.4],
  ] as [number, number, number][],
} as const;

export type Px = (v: number) => number;

/** Vertical wavy line (shoreline) at relative x, top to bottom. */
export function shorePath(X: Px, Y: Px, x: number, amp: number, n: number): string {
  let d = `M${X(x)},${Y(0)}`;
  for (let i = 0; i < n; i++) {
    const y1 = (i + 0.5) / n;
    const y2 = (i + 1) / n;
    d += ` Q${X(x + (i % 2 === 0 ? amp : -amp))},${Y(y1)} ${X(x)},${Y(y2)}`;
  }
  return d;
}

/** Closed area from a shoreline to the right edge. */
export function shoreFill(X: Px, Y: Px, x: number, amp: number, n: number): string {
  return `${shorePath(X, Y, x, amp, n)} L${X(1)},${Y(1)} L${X(1)},${Y(0)} Z`;
}

/** Dashed footpaths between entrances, stages and the alley. */
export function footpaths(X: Px, Y: Px): string[] {
  const c = (pts: number[]) => {
    const [x0, y0, ...rest] = pts;
    let d = `M${X(x0!)},${Y(y0!)}`;
    for (let i = 0; i + 5 < rest.length + 1; i += 6) {
      d += ` C${X(rest[i]!)},${Y(rest[i + 1]!)} ${X(rest[i + 2]!)},${Y(rest[i + 3]!)} ${X(rest[i + 4]!)},${Y(rest[i + 5]!)}`;
    }
    return d;
  };
  return [
    // North entrance -> promenade -> Main Stage
    c([0.15, 0.24, 0.28, 0.26, 0.32, 0.4, 0.4, 0.4, 0.5, 0.4, 0.56, 0.4, 0.64, 0.36]),
    // South entrance -> Dome -> Sunrise Stage
    c([0.15, 0.76, 0.3, 0.74, 0.36, 0.58, 0.45, 0.57, 0.54, 0.56, 0.6, 0.6, 0.7, 0.7]),
    // Spine between promenade and lower path
    c([0.4, 0.4, 0.42, 0.47, 0.44, 0.52, 0.45, 0.57]),
    // Exit B -> alley
    c([0.15, 0.5, 0.17, 0.49, 0.19, 0.48, 0.22, 0.48]),
    // Beach path along the shore -> Exit C
    c([0.8, 0.42, 0.83, 0.6, 0.86, 0.8, 0.84, 0.98]),
    // Exit A -> Palm Garden
    c([0.3, 0.02, 0.3, 0.06, 0.29, 0.08, 0.27, 0.1]),
  ];
}

/** Car park stall lines. */
export function stallLines(X: Px, Y: Px): string[] {
  const out: string[] = [];
  for (const p of SCENE.carParks) {
    for (let y = p.y1 + 0.03; y < p.y2 - 0.01; y += 0.03) {
      out.push(`M${X(p.x1 + 0.006)},${Y(y)} L${X(p.x2 - 0.006)},${Y(y)}`);
    }
  }
  return out;
}

/** Tent centers in the camping area (deterministic grid with jitter). */
export function tents(): { x: number; y: number; hue: number }[] {
  const { x1, y1, x2, y2 } = SCENE.camping;
  const out: { x: number; y: number; hue: number }[] = [];
  let k = 0;
  for (let y = y1 + 0.04; y < y2; y += 0.065) {
    for (let x = x1 + 0.02; x < x2 - 0.005; x += 0.035) {
      const jx = ((k * 37) % 7) / 700;
      const jy = ((k * 53) % 5) / 500;
      if ((k * 13) % 9 !== 4) out.push({ x: x + jx, y: y + jy, hue: k % 4 });
      k++;
    }
  }
  return out;
}

/** Simple A-frame tent: triangle + door. `s` = size in px. */
export function tentPath(cx: number, cy: number, s: number): { body: string; door: string } {
  return {
    body: `M${cx - s},${cy + s * 0.6} L${cx},${cy - s * 0.7} L${cx + s},${cy + s * 0.6} Z`,
    door: `M${cx - s * 0.25},${cy + s * 0.6} L${cx},${cy - s * 0.05} L${cx + s * 0.25},${cy + s * 0.6} Z`,
  };
}

/** Palm silhouette: trunk + 4 fronds, `k` = scale in px. */
export function palmPaths(px: number, py: number, k: number): { trunk: string; fronds: string[] } {
  const fronds: string[] = [];
  for (const dir of [-1, 1]) {
    fronds.push(`M${px - k},${py - 28 * k} q${dir * 8 * k},${-6 * k} ${dir * 15 * k},${2 * k} q${-dir * 7 * k},${-2 * k} ${-dir * 15 * k},${-2 * k}`);
    fronds.push(`M${px - k},${py - 28 * k} q${dir * 6 * k},${3 * k} ${dir * 11 * k},${10 * k} q${-dir * 6 * k},${-5 * k} ${-dir * 11 * k},${-10 * k}`);
  }
  return { trunk: `M${px},${py} q${2 * k},${-14 * k} ${-1 * k},${-28 * k}`, fronds };
}

export const TENT_COLORS = ['#FF8A3D', '#1EC8FF', '#E83FD0', '#FFD23D'];

/** Ground labels drawn in the app too (zone names come from pins/zones). */
export const GROUND_LABELS: { text: string; x: number; y: number; rotate?: number; size: number; color: string }[] = [
  { text: 'BLACK SEA', x: 0.945, y: 0.5, rotate: 90, size: 0.022, color: '#FFFFFF' },
  { text: 'BEACH', x: 0.835, y: 0.25, rotate: 90, size: 0.012, color: '#F2C46D' },
  { text: 'COASTAL ROAD', x: 0.043, y: 0.62, rotate: -90, size: 0.011, color: '#9583C4' },
  { text: 'P1', x: 0.103, y: 0.28, size: 0.016, color: '#C9B8F0' },
  { text: 'P2', x: 0.103, y: 0.68, size: 0.016, color: '#C9B8F0' },
  { text: 'DROP-OFF', x: 0.103, y: 0.905, size: 0.008, color: '#C9B8F0' },
];
