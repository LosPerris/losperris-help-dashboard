'use client';

import { useEffect, useState } from 'react';

export type PresenceState = 'open' | 'closing';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Mantiene montado un modal/popover mientras corre su animación de salida.
 * Devuelve `present` (renderizar o no) y `state` para `data-state` (`open` | `closing`).
 */
export function usePresence(open: boolean, exitMs = 140): { present: boolean; state: PresenceState } {
  const [present, setPresent] = useState(open);
  const [state, setState] = useState<PresenceState>(open ? 'open' : 'closing');

  useEffect(() => {
    if (open) {
      setPresent(true);
      setState('open');
      return;
    }
    setState('closing');
    const ms = prefersReducedMotion() ? 0 : exitMs;
    const t = window.setTimeout(() => setPresent(false), ms);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);

  return { present: present || open, state: open ? 'open' : state };
}
