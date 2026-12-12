import { StyleSheet } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors } from '../../theme';
import {
  GROUND_LABELS,
  SCENE,
  TENT_COLORS,
  footpaths,
  palmPaths,
  shoreFill,
  shorePath,
  stallLines,
  tentPath,
  tents,
} from './venueScene';

export type VenueGroundProps = {
  width: number;
  height: number;
  /** 1 while the map is being panned/zoomed; waves only move when 0. */
  busy?: SharedValue<number>;
};

/**
 * Original vector beach scene used when no venue image is available (mock mode):
 * road + car parks on the left (west), festival grounds, sand and the Black Sea on the right (east),
 * footpaths, palms and tents in the camping. Same geometry as assets/fan/venue-map.svg.
 */
export function VenueGround({ width: w, height: h, busy }: VenueGroundProps) {
  const reduced = useReducedMotion();
  const wave = useSharedValue(0);
  useAnimatedReaction(
    () => (busy ? busy.value : 0),
    (b) => {
      if (reduced) return;
      if (b === 0) {
        wave.value = withRepeat(withSequence(withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) }), withTiming(-1, { duration: 3500, easing: Easing.inOut(Easing.sin) })), -1, true);
      } else {
        cancelAnimation(wave);
      }
    },
    [reduced],
  );
  const waveStyle = useAnimatedStyle(() => ({ transform: [{ translateX: wave.value * w * 0.008 }] }));
  const X = (v: number) => v * w;
  const Y = (v: number) => v * h;
  const s = w / SCENE.width; // px scale vs the 1600 px reference
  const { road, carParks, dropOff } = SCENE;

  return (
    <>
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="ground" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#1A0B3D" />
          <Stop offset="1" stopColor={colors.mapGround} />
        </LinearGradient>
        <LinearGradient id="sand" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colors.sand} stopOpacity={0.3} />
          <Stop offset="1" stopColor={colors.sand} stopOpacity={0.6} />
        </LinearGradient>
        <LinearGradient id="sea" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colors.sea} stopOpacity={0.85} />
          <Stop offset="1" stopColor={colors.seaDeep} stopOpacity={1} />
        </LinearGradient>
      </Defs>

      {/* Grounds + west strip (road side) */}
      <Rect x={0} y={0} width={w} height={h} rx={14 * s} fill="url(#ground)" />
      <Rect x={0} y={0} width={X(SCENE.fenceX)} height={h} fill="#0E0624" opacity={0.8} />

      {/* Road */}
      <Rect x={X(road.x1)} y={0} width={X(road.x2 - road.x1)} height={h} fill={colors.mapGrid} />
      <Path d={`M${X((road.x1 + road.x2) / 2)},0 L${X((road.x1 + road.x2) / 2)},${h}`} stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={2 * s} strokeDasharray={`${14 * s} ${12 * s}`} />

      {/* Car parks + drop-off */}
      {carParks.map((p) => (
        <Rect key={p.label} x={X(p.x1)} y={Y(p.y1)} width={X(p.x2 - p.x1)} height={Y(p.y2 - p.y1)} rx={6 * s} fill={colors.mapGrid} stroke={colors.border} strokeWidth={2 * s} />
      ))}
      <G stroke={colors.textDim} strokeOpacity={0.4} strokeWidth={1.5 * s}>
        {stallLines(X, Y).map((d, i) => <Path key={i} d={d} />)}
      </G>
      <Rect x={X(dropOff.x1)} y={Y(dropOff.y1)} width={X(dropOff.x2 - dropOff.x1)} height={Y(dropOff.y2 - dropOff.y1)} rx={30 * s} fill="none" stroke={colors.textDim} strokeOpacity={0.6} strokeWidth={6 * s} />

      {/* Fence (west, north, south) */}
      <Path
        d={`M${X(SCENE.sandX + 0.06)},${Y(0.015)} L${X(SCENE.fenceX)},${Y(0.015)} L${X(SCENE.fenceX)},${Y(0.985)} L${X(SCENE.sandX + 0.06)},${Y(0.985)}`}
        stroke={colors.textMuted} strokeOpacity={0.5} strokeWidth={3 * s} strokeDasharray={`${4 * s} ${6 * s}`} fill="none"
      />

      {/* Beach + sea on the right */}
      <Path d={shoreFill(X, Y, SCENE.sandX, 0.008, 6)} fill="url(#sand)" />
      <Path d={shoreFill(X, Y, SCENE.seaX, 0.012, 8)} fill="url(#sea)" />

      {/* Footpaths */}
      <G stroke={colors.textDim} strokeOpacity={0.4} strokeWidth={9 * s} strokeDasharray={`${10 * s} ${9 * s}`} fill="none" strokeLinecap="round">
        {footpaths(X, Y).map((d, i) => <Path key={i} d={d} />)}
      </G>

      {/* Camping tents */}
      {tents().map((t, i) => {
        const tp = tentPath(X(t.x), Y(t.y), 14 * s);
        return (
          <G key={i} opacity={0.75}>
            <Path d={tp.body} fill={TENT_COLORS[t.hue]} />
            <Path d={tp.door} fill={colors.bg} opacity={0.7} />
          </G>
        );
      })}

      {/* Palms */}
      {SCENE.palms.map(([x, y, size], i) => {
        const pp = palmPaths(X(x), Y(y), size * s * 0.55);
        return (
          <G key={i} opacity={0.9}>
            <Path d={pp.trunk} stroke={colors.palm} strokeWidth={2.6 * size * s * 0.55} fill="none" strokeLinecap="round" />
            {pp.fronds.map((d, j) => <Path key={j} d={d} fill={colors.palm} />)}
          </G>
        );
      })}

      {/* Ground labels */}
      {GROUND_LABELS.map((l) => (
        <SvgText
          key={l.text}
          x={X(l.x)}
          y={Y(l.y)}
          fill={l.color}
          fillOpacity={0.7}
          fontSize={l.size * w}
          fontWeight="900"
          letterSpacing={l.size * w * 0.25}
          textAnchor="middle"
          alignmentBaseline="middle"
          rotation={l.rotate ?? 0}
          origin={`${X(l.x)}, ${Y(l.y)}`}
        >
          {l.text}
        </SvgText>
      ))}
    </Svg>
    <Animated.View style={[StyleSheet.absoluteFill, waveStyle]} pointerEvents="none">
      <Svg width={w} height={h}>
        <Path d={shorePath(X, Y, SCENE.seaX + 0.035, 0.008, 10)} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={2 * s} fill="none" />
        <Path d={shorePath(X, Y, SCENE.seaX + 0.075, 0.006, 12)} stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={1.6 * s} fill="none" />
      </Svg>
    </Animated.View>
    </>
  );
}
