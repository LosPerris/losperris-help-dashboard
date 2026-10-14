'use client';

import { useCallback, useEffect, useState } from 'react';

type ToastState = { type: 'ok' | 'err'; text: string } | null;

/** Aviso flotante abajo a la derecha que se oculta solo. */
export function useToast(durationMs = 4000) {
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), durationMs);
    return () => clearTimeout(t);
  }, [toast, durationMs]);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => setToast({ type, text }), []);

  const toastNode = toast ? (
    <div
      role="status"
      className={`fixed right-4 bottom-4 z-[60] max-w-sm rounded-xl border px-4 py-3 text-sm shadow-lg ${
        toast.type === 'err'
          ? 'border-red-500/35 bg-[var(--lp-danger-bg)] text-red-200'
          : 'border-emerald-500/35 bg-[var(--lp-success-bg)] text-emerald-200'
      }`}
    >
      {toast.text}
    </div>
  ) : null;

  return { showToast, toastNode };
}
