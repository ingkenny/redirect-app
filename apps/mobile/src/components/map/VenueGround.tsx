import { StyleSheet } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '../../theme';

export type VenueGroundProps = { width: number; height: number };

/**
 * Original vector beach scene used when no venue image is available (mock mode):
 * night grounds, sandy beach and the sea along the bottom edge, footpaths, palm silhouettes.
 */
export function VenueGround({ width: w, height: h }: VenueGroundProps) {
  const X = (v: number) => v * w;
  const Y = (v: number) => v * h;

  // Wavy shoreline helpers (relative coords -> px path).
  const wave = (y: number, amp: number, n: number) => {
    let d = `M0,${Y(y)}`;
    for (let i = 0; i < n; i++) {
      const x1 = (i + 0.5) / n;
      const x2 = (i + 1) / n;
      d += ` Q${X(x1)},${Y(y + (i % 2 === 0 ? amp : -amp))} ${X(x2)},${Y(y)}`;
    }
    return d;
  };
  const sandTop = 0.66;
  const seaTop = 0.84;

  const palm = (x: number, y: number, s: number, key: string) => {
    const px = X(x);
    const py = Y(y);
    const k = (s * w) / 100;
    return (
      <G key={key} opacity={0.9}>
        <Path d={`M${px},${py} q${2 * k},${-14 * k} ${-1 * k},${-28 * k}`} stroke={colors.palm} strokeWidth={2.6 * k} fill="none" strokeLinecap="round" />
        {[-1, 1].map((dir) => (
          <G key={dir}>
            <Path d={`M${px - k},${py - 28 * k} q${dir * 8 * k},${-6 * k} ${dir * 15 * k},${2 * k} q${-dir * 7 * k},${-2 * k} ${-dir * 15 * k},${-2 * k}`} fill={colors.palm} />
            <Path d={`M${px - k},${py - 28 * k} q${dir * 6 * k},${3 * k} ${dir * 11 * k},${10 * k} q${-dir * 6 * k},${-5 * k} ${-dir * 11 * k},${-10 * k}`} fill={colors.palm} />
          </G>
        ))}
      </G>
    );
  };

  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1A0B3D" />
          <Stop offset="1" stopColor={colors.mapGround} />
        </LinearGradient>
        <LinearGradient id="sand" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.sand} stopOpacity={0.35} />
          <Stop offset="1" stopColor={colors.sand} stopOpacity={0.6} />
        </LinearGradient>
        <LinearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.sea} stopOpacity={0.85} />
          <Stop offset="1" stopColor={colors.seaDeep} stopOpacity={1} />
        </LinearGradient>
      </Defs>

      {/* Grounds */}
      <Rect x={0} y={0} width={w} height={h} rx={14} fill="url(#ground)" />
      {/* Road along the top */}
      <Rect x={0} y={0} width={w} height={Y(0.035)} fill={colors.mapGrid} />

      {/* Beach + sea */}
      <Path d={`${wave(sandTop, 0.015, 6)} L${w},${h} L0,${h} Z`} fill="url(#sand)" />
      <Path d={`${wave(seaTop, 0.02, 8)} L${w},${h} L0,${h} Z`} fill="url(#sea)" />
      <Path d={wave(seaTop + 0.04, 0.012, 10)} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.5} fill="none" />
      <Path d={wave(seaTop + 0.09, 0.01, 12)} stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={1.2} fill="none" />

      {/* Footpaths */}
      <G stroke={colors.textDim} strokeOpacity={0.35} strokeWidth={Math.max(3, w * 0.006)} strokeDasharray="6 6" fill="none" strokeLinecap="round">
        <Path d={`M${X(0.34)},${Y(0.04)} C${X(0.36)},${Y(0.3)} ${X(0.3)},${Y(0.4)} ${X(0.43)},${Y(0.45)}`} />
        <Path d={`M${X(0.43)},${Y(0.45)} C${X(0.6)},${Y(0.5)} ${X(0.7)},${Y(0.5)} ${X(0.8)},${Y(0.58)}`} />
        <Path d={`M${X(0.03)},${Y(0.42)} C${X(0.2)},${Y(0.45)} ${X(0.28)},${Y(0.44)} ${X(0.43)},${Y(0.45)}`} />
        <Path d={`M${X(0.6)},${Y(0.04)} C${X(0.62)},${Y(0.2)} ${X(0.7)},${Y(0.3)} ${X(0.82)},${Y(0.25)}`} />
        <Path d={`M${X(0.43)},${Y(0.62)} C${X(0.4)},${Y(0.7)} ${X(0.2)},${Y(0.72)} ${X(0.03)},${Y(0.74)}`} />
      </G>

      {/* Palms */}
      {palm(0.06, 0.82, 4, 'p1')}
      {palm(0.15, 0.78, 3.2, 'p2')}
      {palm(0.57, 0.8, 3.6, 'p3')}
      {palm(0.97, 0.86, 4.2, 'p4')}
      {palm(0.26, 0.6, 2.8, 'p5')}
    </Svg>
  );
}
