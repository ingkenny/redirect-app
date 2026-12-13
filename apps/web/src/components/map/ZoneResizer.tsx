'use client';
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Point } from '@redirect/shared';
import { MAP_H, MAP_W } from './VenueCanvas';

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
type Box = { x0: number; y0: number; x1: number; y1: number };

const HANDLES: { id: Handle; fx: number; fy: number; cursor: string }[] = [
  { id: 'nw', fx: 0, fy: 0, cursor: 'nwse-resize' },
  { id: 'n', fx: 0.5, fy: 0, cursor: 'ns-resize' },
  { id: 'ne', fx: 1, fy: 0, cursor: 'nesw-resize' },
  { id: 'e', fx: 1, fy: 0.5, cursor: 'ew-resize' },
  { id: 'se', fx: 1, fy: 1, cursor: 'nwse-resize' },
  { id: 's', fx: 0.5, fy: 1, cursor: 'ns-resize' },
  { id: 'sw', fx: 0, fy: 1, cursor: 'nesw-resize' },
  { id: 'w', fx: 0, fy: 0.5, cursor: 'ew-resize' },
];

/** Smallest size a zone can be shrunk to, in map pixels. */
const MIN_PX = 24;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function bounds(polygon: Point[]): Box {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/**
 * Word-style resize handles around a selected zone (drawn inside VenueCanvas).
 * Corners keep the proportions (hold Shift to stretch freely), the side handles
 * stretch one way. The opposite side stays put. Changes are live; saving is up to the form.
 */
export function ZoneResizer({ polygon, onChange }: { polygon: Point[]; onChange: (polygon: Point[]) => void }) {
  const ref = useRef<SVGGElement>(null);
  const [drag, setDrag] = useState<{ handle: Handle; start: Point[]; box: Box } | null>(null);

  if (polygon.length < 3) return null;
  const box = bounds(polygon);
  const w = (box.x1 - box.x0) * MAP_W;
  const h = (box.y1 - box.y0) * MAP_H;

  function toRelative(clientX: number, clientY: number): Point | null {
    const ctm = ref.current?.ownerSVGElement?.getScreenCTM();
    if (!ctm) return null;
    const local = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: clamp01(local.x / MAP_W), y: clamp01(local.y / MAP_H) };
  }

  function onDown(e: ReactPointerEvent, handle: Handle) {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    setDrag({ handle, start: polygon, box: bounds(polygon) });
  }

  function onMove(e: ReactPointerEvent) {
    if (!drag) return;
    const p = toRelative(e.clientX, e.clientY);
    if (!p) return;
    const { handle, start, box: b } = drag;
    const moveX = handle.includes('e') || handle.includes('w');
    const moveY = handle.includes('n') || handle.includes('s');
    // The side or corner opposite the handle stays where it is.
    const ax = handle.includes('w') ? b.x1 : b.x0;
    const ay = handle.includes('n') ? b.y1 : b.y0;
    const w0 = b.x1 - b.x0 || 1e-6;
    const h0 = b.y1 - b.y0 || 1e-6;
    const minX = MIN_PX / MAP_W / w0;
    const minY = MIN_PX / MAP_H / h0;
    // Distance from the anchor, never past it (no flipping).
    let sx = moveX ? Math.max(minX, (handle.includes('w') ? ax - p.x : p.x - ax) / w0) : 1;
    let sy = moveY ? Math.max(minY, (handle.includes('n') ? ay - p.y : p.y - ay) / h0) : 1;
    if (moveX && moveY && !e.shiftKey) sx = sy = Math.max(sx, sy);
    onChange(start.map((q) => ({ x: clamp01(ax + (q.x - ax) * sx), y: clamp01(ay + (q.y - ay) * sy) })));
  }

  function onUp(e: ReactPointerEvent) {
    e.stopPropagation();
    setDrag(null);
  }

  return (
    <g ref={ref}>
      <rect
        x={box.x0 * MAP_W}
        y={box.y0 * MAP_H}
        width={w}
        height={h}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.85}
        strokeWidth={2}
        strokeDasharray="10 7"
        pointerEvents="none"
      />
      {HANDLES.map((hd) => {
        const cx = box.x0 * MAP_W + w * hd.fx;
        const cy = box.y0 * MAP_H + h * hd.fy;
        const corner = hd.fx !== 0.5 && hd.fy !== 0.5;
        const size = corner ? 22 : 18;
        return (
          <rect
            key={hd.id}
            x={cx - size / 2}
            y={cy - size / 2}
            width={size}
            height={size}
            rx={corner ? 4 : size / 2}
            fill={drag?.handle === hd.id ? '#39FF14' : '#FFFFFF'}
            stroke="#0B0620"
            strokeWidth={4}
            style={{ cursor: hd.cursor }}
            onPointerDown={(e) => onDown(e, hd.id)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClick={(e) => e.stopPropagation()}
          >
            <title>{corner ? 'Drag to resize (Shift: stretch freely)' : 'Drag to stretch'}</title>
          </rect>
        );
      })}
    </g>
  );
}
