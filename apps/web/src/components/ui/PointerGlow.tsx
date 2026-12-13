'use client';
import { useEffect } from 'react';

/** Feeds the cursor position to the small tile under it, for the hover spotlight in .card-zoom. */
export function PointerGlow() {
  useEffect(() => {
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const panel = (e.target as Element | null)?.closest?.<HTMLElement>('.poster-panel.card-zoom');
        if (!panel) return;
        const r = panel.getBoundingClientRect();
        panel.style.setProperty('--mx', `${e.clientX - r.left}px`);
        panel.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
