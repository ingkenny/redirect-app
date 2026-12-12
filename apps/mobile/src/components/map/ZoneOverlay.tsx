import { StyleSheet } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import { colors, withAlpha } from '../../theme';
import { defaultZoneColor } from './poiKinds';
import type { Zone } from './types';

export type ZoneOverlayProps = {
  zones: Zone[];
  /** Rendered map size in px; zone points are relative (0..1). */
  width: number;
  height: number;
  /** zoneId -> color; overrides zone.color (used for live crowd/status coloring). */
  zoneColors?: Record<string, string>;
  showLabels?: boolean;
};

export function resolveZoneColor(zone: Zone, index: number, zoneColors?: Record<string, string>): string {
  return zoneColors?.[zone.id] ?? zone.color ?? defaultZoneColor(index);
}

function centroid(points: Zone['polygon']) {
  const n = points.length || 1;
  const sum = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / n, y: sum.y / n };
}

export function ZoneOverlay({ zones, width, height, zoneColors, showLabels = true }: ZoneOverlayProps) {
  if (width <= 0 || height <= 0) return null;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {zones.map((zone, i) => {
        if (zone.polygon.length < 3) return null;
        const c = resolveZoneColor(zone, i, zoneColors);
        const points = zone.polygon.map((p) => `${p.x * width},${p.y * height}`).join(' ');
        return (
          <Polygon
            key={zone.id}
            points={points}
            fill={withAlpha(c, 0.18)}
            stroke={withAlpha(c, 0.85)}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        );
      })}
      {showLabels &&
        zones.map((zone) => {
          if (zone.polygon.length < 3) return null;
          const ct = centroid(zone.polygon);
          return (
            <SvgText
              key={`${zone.id}-label`}
              x={ct.x * width}
              y={ct.y * height + 22}
              fill={withAlpha(colors.text, 0.55)}
              fontSize={11}
              fontWeight="700"
              textAnchor="middle"
            >
              {zone.name.toUpperCase()}
            </SvgText>
          );
        })}
    </Svg>
  );
}
