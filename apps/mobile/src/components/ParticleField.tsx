import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export type ParticleFieldProps = {
  /** Scroll offset of the screen list; layers move at 0.05 / 0.12 / 0.25 of it (parallax). Omit for drift only. */
  scrollY?: SharedValue<number>;
};

const NEON_GREEN = '#39FF14';
const MAGENTA = '#FF2BD6';

type Dot = { x: number; y: number; color: string; opacity: number };
type LayerSpec = { count: number; size: number; parallax: number; drift: number; dir: 1 | -1; sway: number; swayMs: number; twinkleMs: number; seed: number; lines: boolean };

const LAYERS: LayerSpec[] = [
  { count: 36, size: 1.5, parallax: 0.05, drift: 38000, dir: 1, sway: 10, swayMs: 9000, twinkleMs: 3200, seed: 11, lines: true },
  { count: 30, size: 2.5, parallax: 0.12, drift: 29000, dir: -1, sway: 16, swayMs: 7000, twinkleMs: 2600, seed: 23, lines: false },
  { count: 25, size: 4, parallax: 0.25, drift: 21000, dir: 1, sway: 22, swayMs: 6000, twinkleMs: 4100, seed: 37, lines: false },
];

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDots(spec: LayerSpec, w: number, h: number): Dot[] {
  const r = rng(spec.seed);
  return Array.from({ length: spec.count }, () => {
    const roll = r();
    const accent = roll < 0.08 ? NEON_GREEN : roll < 0.16 ? MAGENTA : null;
    return {
      x: r() * w,
      y: r() * h,
      color: accent ?? '#FFFFFF',
      opacity: accent ? 0.5 : 0.15 + r() * 0.2,
    };
  });
}

/** One depth layer: 2 stacked copies (period = screen height) so vertical wrapping never shows a gap. */
const Layer = memo(function Layer({ spec, w, h, scrollY, reduced }: { spec: LayerSpec; w: number; h: number; scrollY?: SharedValue<number>; reduced: boolean }) {
  const dots = useMemo(() => makeDots(spec, w, h), [spec, w, h]);
  const links = useMemo(() => {
    if (!spec.lines) return [];
    const out: { a: Dot; b: Dot }[] = [];
    for (let i = 0; i < dots.length; i++)
      for (let j = i + 1; j < dots.length; j++) {
        if (Math.hypot(dots[i]!.x - dots[j]!.x, dots[i]!.y - dots[j]!.y) < 90) out.push({ a: dots[i]!, b: dots[j]! });
      }
    return out.slice(0, 24);
  }, [dots, spec.lines]);

  const drift = useSharedValue(0);
  const sway = useSharedValue(0);
  const twinkle = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    drift.value = withRepeat(withTiming(1, { duration: spec.drift, easing: Easing.linear }), -1, false);
    sway.value = withRepeat(withTiming(1, { duration: spec.swayMs, easing: Easing.inOut(Easing.sin) }), -1, true);
    twinkle.value = withRepeat(withTiming(1, { duration: spec.twinkleMs, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, spec, drift, sway, twinkle]);

  const style = useAnimatedStyle(() => {
    if (reduced) return { opacity: 0.9 };
    const off = (scrollY ? scrollY.value * spec.parallax : 0) + drift.value * h * spec.dir;
    const m = ((off % h) + h) % h;
    return {
      opacity: 0.7 + 0.3 * twinkle.value,
      transform: [{ translateY: -m }, { translateX: (sway.value - 0.5) * 2 * spec.sway }],
    };
  });

  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h * 2 }, style]}>
      <Svg width={w} height={h * 2}>
        {[0, h].map((dy) => (
          <Layers key={dy} dots={dots} links={links} dy={dy} size={spec.size} />
        ))}
      </Svg>
    </Animated.View>
  );
});

function Layers({ dots, links, dy, size }: { dots: Dot[]; links: { a: Dot; b: Dot }[]; dy: number; size: number }) {
  return (
    <>
      {links.map((l, i) => (
        <Line key={`l${i}`} x1={l.a.x} y1={l.a.y + dy} x2={l.b.x} y2={l.b.y + dy} stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={1} />
      ))}
      {dots.map((d, i) => (
        <Circle key={i} cx={d.x} cy={d.y + dy} r={size / 2} fill={d.color} fillOpacity={d.opacity} />
      ))}
    </>
  );
}

/** Absolute-fill, non-interactive dot field: 3 parallax depth layers, drifting and twinkling on the UI thread. Place first in the screen root. */
export function ParticleField({ scrollY }: ParticleFieldProps) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {LAYERS.map((spec) => (
        <Layer key={spec.seed} spec={spec} w={width} h={height} scrollY={scrollY} reduced={reduced} />
      ))}
    </View>
  );
}
