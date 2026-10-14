'use client';

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

export type SmartPlacement = 'up' | 'down';

/**
 * Posiciona un panel flotante (portal + position: fixed) junto a su ancla.
 * Elige arriba/abajo según el espacio, alinea a la derecha o izquierda del ancla para no salirse,
 * limita max-height al espacio disponible (el panel hace scroll interno) y se recalcula en scroll/resize.
 */
export function useSmartPosition(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  opts: { preferred?: SmartPlacement; gap?: number; margin?: number; align?: 'start' | 'end' } = {}
): CSSProperties {
  const { preferred = 'down', gap = 6, margin = 8, align = 'start' } = opts;
  const [style, setStyle] = useState<CSSProperties>({ position: 'fixed', top: 0, left: 0, visibility: 'hidden' });

  useLayoutEffect(() => {
    if (!open) {
      setStyle({ position: 'fixed', top: 0, left: 0, visibility: 'hidden' });
      return;
    }
    function place() {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const a = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Tamaño natural (sin el límite que pusimos antes).
      const prevMax = panel.style.maxHeight;
      panel.style.maxHeight = 'none';
      const w = panel.offsetWidth;
      const h = panel.scrollHeight;
      panel.style.maxHeight = prevMax;

      const below = vh - a.bottom - gap - margin;
      const above = a.top - gap - margin;
      let side: SmartPlacement = preferred;
      if (side === 'down' && h > below && above > below) side = 'up';
      if (side === 'up' && h > above && below > above) side = 'down';
      const space = Math.max(120, side === 'down' ? below : above);
      const height = Math.min(h, space);
      let top = side === 'down' ? a.bottom + gap : a.top - gap - height;
      top = Math.min(Math.max(margin, top), vh - margin - height);

      // Horizontal: alinea con el inicio o el final del ancla; si no cabe, prueba el otro lado y luego recorta.
      let left = align === 'start' ? a.left : a.right - w;
      if (left + w > vw - margin) left = a.right - w;
      if (left < margin) left = a.left;
      left = Math.min(Math.max(margin, left), vw - margin - w);

      setStyle({ position: 'fixed', top, left, maxHeight: space, visibility: 'visible' });
    }
    place();
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        place();
      });
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [open, anchorRef, panelRef, preferred, gap, margin, align]);

  return style;
}
