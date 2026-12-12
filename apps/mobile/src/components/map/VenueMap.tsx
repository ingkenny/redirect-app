import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, radius, spacing, typography } from '../../theme';
import { MapMarker, MARKER_H, MARKER_W } from './MapMarker';
import { MapPin, PIN_SIZE } from './MapPin';
import { VenueGround } from './VenueGround';
import { ZoneOverlay } from './ZoneOverlay';
import type { Poi, PoiKind, Point, Zone } from './types';
import { useVenueMapUrl } from './useVenueMapUrl';

export type VenueMapProps = {
  pois: Poi[];
  zones?: Zone[];
  /** zoneId -> color (live crowd/cleanup status). */
  zoneColors?: Record<string, string>;
  highlightPoiId?: string;
  onPoiPress?: (poi: Poi) => void;
  /** Tap on empty map area; coords relative to the venue image (0..1). */
  onMapPress?: (point: Point) => void;
  /** If set and non-empty, only POIs of these kinds are shown. */
  filterKinds?: PoiKind[];
  /** Dropped pin at a relative point (0..1); not tappable, drawn above zones and POIs. */
  marker?: Point;
  /** Small caption above the marker. */
  markerLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const FOCUS_SCALE = 2.2;
/** width / height of the venue image until the real image reports its size. */
const DEFAULT_ASPECT = 1.6; // plan: venue PNG ~1600x1000
const HIT_RADIUS = PIN_SIZE / 2 + 10;
const TIMING = { duration: 280 };

function clamp(v: number, min: number, max: number) {
  'worklet';
  return Math.min(max, Math.max(min, v));
}

/** Keeps the scaled content covering the container (or centered if smaller). */
function clampOffset(t: number, s: number, content: number, container: number) {
  'worklet';
  const max = Math.max(0, (s * content - container) / 2);
  return clamp(t, -max, max);
}

export function VenueMap({
  pois,
  zones,
  zoneColors,
  highlightPoiId,
  onPoiPress,
  onMapPress,
  filterKinds,
  marker,
  markerLabel,
  style,
}: VenueMapProps) {
  const { url, isLoading } = useVenueMapUrl();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [aspect, setAspect] = useState(DEFAULT_ASPECT);
  const [zoomed, setZoomed] = useState(false);

  // Rendered content size: "contain" the venue image inside the container.
  const content = useMemo(() => {
    if (box.w <= 0 || box.h <= 0) return { w: 0, h: 0 };
    return box.w / box.h > aspect ? { w: box.h * aspect, h: box.h } : { w: box.w, h: box.w / aspect };
  }, [box, aspect]);

  const visiblePois = useMemo(() => {
    if (!filterKinds || filterKinds.length === 0) return pois;
    const set = new Set(filterKinds);
    return pois.filter((p) => set.has(p.kind) || p.id === highlightPoiId);
  }, [pois, filterKinds, highlightPoiId]);

  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  // Mirror sizes into shared values so worklets can clamp.
  // 1 while the view is moving (+500 ms), 0 when idle: gates the decorative sea waves.
  const busy = useSharedValue(0);
  useAnimatedReaction(
    () => scale.value + tx.value + ty.value,
    (cur, prev) => {
      if (prev === null || cur === prev) return;
      busy.value = 1;
      busy.value = withDelay(500, withTiming(0, { duration: 0 }));
    },
  );
  const cw = useSharedValue(0);
  const ch = useSharedValue(0);
  const bw = useSharedValue(0);
  const bh = useSharedValue(0);

  useEffect(() => {
    cw.value = content.w;
    ch.value = content.h;
    bw.value = box.w;
    bh.value = box.h;
    tx.value = clampOffset(tx.value, scale.value, content.w, box.w);
    ty.value = clampOffset(ty.value, scale.value, content.h, box.h);
  }, [content, box, cw, ch, bw, bh, tx, ty, scale]);

  useAnimatedReaction(
    () => scale.value > 1.05,
    (isZoomed, prev) => {
      if (isZoomed !== prev) scheduleOnRN(setZoomed, isZoomed);
    },
  );

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      const prev = scale.value;
      const next = clamp(prev * e.scaleChange, MIN_SCALE, MAX_SCALE);
      const k = next / prev;
      // Keep the focal point fixed under the fingers.
      const fx = e.focalX - bw.value / 2;
      const fy = e.focalY - bh.value / 2;
      scale.value = next;
      tx.value = clampOffset(tx.value * k + fx * (1 - k), next, cw.value, bw.value);
      ty.value = clampOffset(ty.value * k + fy * (1 - k), next, ch.value, bh.value);
    },
  });

  const pan = usePanGesture({
    minDistance: 4,
    onUpdate: (e) => {
      'worklet';
      tx.value = clampOffset(tx.value + e.changeX, scale.value, cw.value, bw.value);
      ty.value = clampOffset(ty.value + e.changeY, scale.value, ch.value, bh.value);
    },
  });

  const handleTap = useCallback(
    (px: number, py: number) => {
      if (content.w <= 0) return;
      const s = scale.value;
      const cx = box.w / 2 + tx.value;
      const cy = box.h / 2 + ty.value;

      // 1) Pin hit-test in screen space (pins keep constant on-screen size).
      let best: Poi | undefined;
      let bestDist = HIT_RADIUS;
      for (const poi of visiblePois) {
        const sx = cx + s * (poi.x * content.w - content.w / 2);
        const sy = cy + s * (poi.y * content.h - content.h / 2);
        const d = Math.hypot(sx - px, sy - py);
        if (d <= bestDist) {
          best = poi;
          bestDist = d;
        }
      }
      if (best) {
        onPoiPress?.(best);
        return;
      }

      // 2) Empty map tap -> relative coords.
      const rx = ((px - cx) / s + content.w / 2) / content.w;
      const ry = ((py - cy) / s + content.h / 2) / content.h;
      if (rx >= 0 && rx <= 1 && ry >= 0 && ry <= 1) onMapPress?.({ x: rx, y: ry });
    },
    [box, content, visiblePois, onPoiPress, onMapPress, scale, tx, ty],
  );

  const tap = useTapGesture({
    runOnJS: true,
    maxDistance: 10,
    onActivate: (e) => handleTap(e.x, e.y),
  });

  const gesture = useSimultaneousGestures(pinch, pan, tap);

  // Center + zoom on the highlighted POI (e.g. "best exit").
  useEffect(() => {
    if (!highlightPoiId || content.w <= 0) return;
    const poi = pois.find((p) => p.id === highlightPoiId);
    if (!poi) return;
    const s = Math.max(scale.value, FOCUS_SCALE);
    const targetX = clampOffset(-s * (poi.x * content.w - content.w / 2), s, content.w, box.w);
    const targetY = clampOffset(-s * (poi.y * content.h - content.h / 2), s, content.h, box.h);
    scale.value = withTiming(s, TIMING);
    tx.value = withTiming(targetX, TIMING);
    ty.value = withTiming(targetY, TIMING);
  }, [highlightPoiId, pois, content, box, scale, tx, ty]);

  const resetView = useCallback(() => {
    scale.value = withTiming(1, TIMING);
    tx.value = withTiming(0, TIMING);
    ty.value = withTiming(0, TIMING);
  }, [scale, tx, ty]);

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));
  // Pins stay the same size on screen while the map zooms.
  const pinCounterScale = useAnimatedStyle(() => ({ transform: [{ scale: 1 / scale.value }] }));

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((b) => (b.w === width && b.h === height ? b : { w: width, h: height }));
  }, []);

  return (
    <GestureHandlerRootView style={[styles.root, style]}>
      <GestureDetector gesture={gesture}>
        <View style={styles.viewport} onLayout={onLayout} accessibilityLabel="Venue map. Pinch to zoom, drag to move.">
          {content.w > 0 && (
            <Animated.View style={[{ width: content.w, height: content.h }, contentStyle]}>
              {url ? (
                <Image
                  source={{ uri: url }}
                  style={StyleSheet.absoluteFill}
                  contentFit="fill"
                  onLoad={(e) => {
                    const { width, height } = e.source;
                    if (width > 0 && height > 0) setAspect(width / height);
                  }}
                />
              ) : (
                <VenueGround width={content.w} height={content.h} busy={busy} />
              )}
              {zones && zones.length > 0 && (
                <ZoneOverlay zones={zones} width={content.w} height={content.h} zoneColors={zoneColors} />
              )}
              {visiblePois.map((poi) => {
                const highlighted = poi.id === highlightPoiId;
                const size = highlighted ? PIN_SIZE * 1.25 : PIN_SIZE;
                return (
                  <Animated.View
                    key={poi.id}
                    pointerEvents="none"
                    style={[
                      styles.pin,
                      {
                        left: poi.x * content.w - size / 2,
                        top: poi.y * content.h - size / 2,
                        zIndex: highlighted ? 2 : 1,
                      },
                      pinCounterScale,
                    ]}
                  >
                    <MapPin kind={poi.kind} highlighted={highlighted} />
                  </Animated.View>
                );
              })}
              {marker ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.pin,
                    {
                      left: marker.x * content.w - MARKER_W / 2,
                      top: marker.y * content.h - MARKER_H,
                      width: MARKER_W,
                      height: MARKER_H,
                      zIndex: 10,
                      transformOrigin: '50% 100%',
                    },
                    pinCounterScale,
                  ]}
                >
                  <MapMarker x={marker.x} y={marker.y} label={markerLabel} />
                </Animated.View>
              ) : null}
            </Animated.View>
          )}
          {isLoading && (
            <View style={styles.loading} pointerEvents="none">
              <ActivityIndicator color={colors.text} />
            </View>
          )}
        </View>
      </GestureDetector>
      {zoomed && (
        <Pressable
          onPress={resetView}
          style={({ pressed }) => [styles.reset, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel="Reset map zoom"
        >
          <Text style={[typography.overline, { color: colors.text }]}>Reset</Text>
        </Pressable>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  pin: { position: 'absolute' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  reset: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.accent,
  },
});
