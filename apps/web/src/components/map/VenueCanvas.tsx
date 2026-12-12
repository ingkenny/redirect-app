'use client';
import { useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from 'react';
import type { Point, Poi, Zone } from '@redirect/shared';
import { POI_META } from '@/lib/format';
import { useVenueMapUrl } from '@/lib/queries';

// The venue image is 1600x1000; we draw everything in that coordinate space and
// convert to / from the relative 0..1 coordinates used by the api.
export const MAP_W = 1600;
export const MAP_H = 1000;

export type ZoneStyle = { fill?: string; stroke?: string; opacity?: number; label?: string | null; dashed?: boolean };
export type PoiStyle = { color?: string; pulse?: boolean; dim?: boolean; label?: string | null; size?: number; labelSize?: number };

type Props = {
  pois?: Poi[];
  zones?: Zone[];
  zoneStyle?: (zone: Zone) => ZoneStyle;
  poiStyle?: (poi: Poi) => PoiStyle;
  selectedPoiId?: string | null;
  selectedZoneId?: string | null;
  onMapClick?: (point: Point) => void;
  onPoiClick?: (poi: Poi) => void;
  onZoneClick?: (zone: Zone) => void;
  /** Enables dragging pins; called once on drop with the new relative position. */
  onPoiMove?: (poi: Poi, point: Point) => void;
  /** Polygon being drawn (relative points). */
  draft?: Point[];
  /** A single marker (e.g. an incident location). */
  marker?: Point | null;
  showLabels?: boolean;
  cursor?: string;
  className?: string;
  /** SVG drawn over the venue image but under zones and pins (e.g. a heatmap). */
  underlay?: ReactNode;
  children?: ReactNode;
};

const px = (p: Point) => ({ x: p.x * MAP_W, y: p.y * MAP_H });
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function VenueCanvas({
  pois = [],
  zones = [],
  zoneStyle,
  poiStyle,
  selectedPoiId,
  selectedZoneId,
  onMapClick,
  onPoiClick,
  onZoneClick,
  onPoiMove,
  draft,
  marker,
  showLabels = false,
  cursor,
  className = '',
  underlay,
  children,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const { data: url } = useVenueMapUrl();
  const [drag, setDrag] = useState<{ id: string; start: Point; at: Point; moved: boolean } | null>(null);

  function toRelative(clientX: number, clientY: number): Point | null {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const local = pt.matrixTransform(ctm.inverse());
    return { x: clamp01(local.x / MAP_W), y: clamp01(local.y / MAP_H) };
  }

  function onPinDown(e: ReactPointerEvent, poi: Poi) {
    e.stopPropagation();
    if (!onPoiMove) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    const p = { x: poi.x, y: poi.y };
    setDrag({ id: poi.id, start: p, at: p, moved: false });
  }

  function onPointerMove(e: ReactPointerEvent) {
    if (!drag) return;
    const p = toRelative(e.clientX, e.clientY);
    if (!p) return;
    const moved = drag.moved || Math.hypot((p.x - drag.start.x) * MAP_W, (p.y - drag.start.y) * MAP_H) > 6;
    setDrag({ ...drag, at: p, moved });
  }

  function onPinUp(e: ReactPointerEvent, poi: Poi) {
    e.stopPropagation();
    if (drag && drag.id === poi.id && drag.moved) onPoiMove?.(poi, drag.at);
    else onPoiClick?.(poi);
    setDrag(null);
  }

  return (
    <div className={`relative w-full overflow-hidden rounded-3xl border-2 border-line/70 bg-[#140a2e] shadow-[0_0_40px_-12px] shadow-violet ${className}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        className="block h-auto w-full touch-none select-none"
        style={{ cursor: drag ? 'grabbing' : cursor }}
        onPointerMove={onPointerMove}
        onClick={(e) => {
          if (!onMapClick) return;
          const p = toRelative(e.clientX, e.clientY);
          if (p) onMapClick(p);
        }}
      >
        {url && <image href={url} x={0} y={0} width={MAP_W} height={MAP_H} preserveAspectRatio="xMidYMid slice" />}

        {underlay}

        {zones.map((z) => {
          const s = zoneStyle?.(z) ?? {};
          const selected = z.id === selectedZoneId;
          const pts = z.polygon.map((p) => `${p.x * MAP_W},${p.y * MAP_H}`).join(' ');
          const c = centroid(z.polygon);
          const label = s.label === undefined ? z.name : s.label;
          return (
            <g
              key={z.id}
              onClick={
                onZoneClick
                  ? (e) => {
                      e.stopPropagation();
                      onZoneClick(z);
                    }
                  : undefined
              }
              style={onZoneClick ? { cursor: 'pointer' } : undefined}
            >
              <polygon
                points={pts}
                fill={s.fill ?? z.color}
                fillOpacity={s.opacity ?? 0.18}
                stroke={selected ? '#FFFFFF' : (s.stroke ?? s.fill ?? z.color)}
                strokeWidth={selected ? 5 : 2.5}
                strokeDasharray={s.dashed ? '14 10' : undefined}
                strokeLinejoin="round"
              />
              {label && (
                <text
                  x={c.x * MAP_W}
                  y={c.y * MAP_H}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={26}
                  fontWeight={700}
                  fill="#FFFFFF"
                  stroke="#0B0620"
                  strokeWidth={6}
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {label}
                </text>
              )}
            </g>
          );
        })}

        {draft && draft.length > 0 && (
          <g pointerEvents="none">
            <polyline
              points={draft.map((p) => `${p.x * MAP_W},${p.y * MAP_H}`).join(' ')}
              fill={draft.length > 2 ? 'rgba(255,43,214,0.15)' : 'none'}
              stroke="#FF2BD6"
              strokeWidth={4}
              strokeDasharray="12 8"
            />
            {draft.map((p, i) => (
              <circle key={i} cx={p.x * MAP_W} cy={p.y * MAP_H} r={i === 0 ? 11 : 8} fill={i === 0 ? '#FF2BD6' : '#FFFFFF'} stroke="#0B0620" strokeWidth={3} />
            ))}
          </g>
        )}

        {pois.map((poi) => {
          const s = poiStyle?.(poi) ?? {};
          const meta = POI_META[poi.kind];
          const color = s.color ?? meta.color;
          const pos = drag?.id === poi.id ? px(drag.at) : px(poi);
          const selected = poi.id === selectedPoiId;
          const r = s.size ?? 17;
          const label = s.label === undefined ? (showLabels ? poi.name : null) : s.label;
          return (
            <g
              key={poi.id}
              transform={`translate(${pos.x} ${pos.y})`}
              opacity={s.dim ? 0.35 : 1}
              style={{ cursor: onPoiMove ? 'grab' : onPoiClick ? 'pointer' : undefined }}
              onPointerDown={(e) => onPinDown(e, poi)}
              onPointerUp={(e) => (onPoiMove ? onPinUp(e, poi) : undefined)}
              onClick={(e) => {
                e.stopPropagation();
                if (!onPoiMove) onPoiClick?.(poi);
              }}
            >
              <title>{`${poi.name} · ${meta.label}${poi.is_public ? '' : ' (crew only)'}`}</title>
              {s.pulse && <circle r={r} fill={color} className="pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
              {selected && <circle r={r + 9} fill="none" stroke="#FFFFFF" strokeWidth={4} />}
              <circle r={r} fill={color} stroke="#0B0620" strokeWidth={4} strokeDasharray={poi.is_public ? undefined : '5 4'} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={meta.glyph.length > 1 ? 13 : 18} fontWeight={800} fill="#0B0620" pointerEvents="none">
                {meta.glyph}
              </text>
              {label && (
                <text y={r + (s.labelSize ?? 20) + 4} textAnchor="middle" fontSize={s.labelSize ?? 20} fontWeight={700} fill="#FFFFFF" stroke="#0B0620" strokeWidth={5} paintOrder="stroke" pointerEvents="none">
                  {label}
                </text>
              )}
            </g>
          );
        })}

        {marker && (
          <g transform={`translate(${marker.x * MAP_W} ${marker.y * MAP_H})`} pointerEvents="none">
            <circle r={44} fill="#FF5A6E" className="pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            <circle r={28} fill="#FF5A6E" stroke="#FFFFFF" strokeWidth={7} />
          </g>
        )}

        {children}
      </svg>
    </div>
  );
}

export function centroid(polygon: Point[]): Point {
  if (!polygon.length) return { x: 0.5, y: 0.5 };
  const sum = polygon.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / polygon.length, y: sum.y / polygon.length };
}
