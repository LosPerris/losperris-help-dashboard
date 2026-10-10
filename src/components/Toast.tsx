'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type ToastTone = 'success' | 'error' | 'info';

type ToastItem = {
  id: number;
  title: string;
  detail?: string;
  tone: ToastTone;
};

type ToastApi = {
  push: (title: string, tone?: ToastTone, detail?: string) => void;
  success: (title: string, detail?: string) => void;
  error: (title: string, detail?: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

let nextId = 1;

const TONE_BAR: Record<ToastTone, string> = {
  success: '#3ba55d',
  error: '#ed4245',
  info: 'var(--lp-accent)',
};

const TONE_LABEL: Record<ToastTone, string> = {
  success: 'Listo',
  error: 'Error',
  info: 'Aviso',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((title: string, tone: ToastTone = 'info', detail?: string) => {
    const id = nextId++;
    setItems((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
    window.setTimeout(() => dismiss(id), 2800);
  }, [dismiss]);

  const api = useMemo<ToastApi>(
    () => ({
      push,
      success: (title, detail) => push(title, 'success', detail),
      error: (title, detail) => push(title, 'error', detail),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed right-4 bottom-4 z-[80] flex w-[min(100%-2rem,20rem)] flex-col gap-2"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto overflow-hidden rounded-[var(--lp-radius-lg)] border border-white/[0.06] bg-[var(--lp-bg-card)]"
          >
            <div className="flex">
              <div className="w-1 shrink-0 self-stretch" style={{ background: TONE_BAR[t.tone] }} />
              <div className="min-w-0 flex-1 px-3.5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
                      {TONE_LABEL[t.tone]}
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-white">{t.title}</div>
                    {t.detail && <p className="mt-1 text-xs leading-relaxed text-[var(--lp-muted)]">{t.detail}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    className="shrink-0 text-zinc-600 hover:text-zinc-300"
                    aria-label="Cerrar"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      push: () => undefined,
      success: () => undefined,
      error: () => undefined,
    } satisfies ToastApi;
  }
  return ctx;
}

/** Show a toast once per message value, then clear it so it cannot stick. */
export function useToastOnMessage(message: string | null | undefined, onClear?: () => void) {
  const toast = useToast();
  const seen = useRef<string | null>(null);

  useEffect(() => {
    if (!message) {
      seen.current = null;
      return;
    }
    if (message === seen.current) return;
    seen.current = message;

    const lower = message.toLowerCase();
    if (lower.includes('error') || lower.includes('inválid') || lower.includes('fall') || lower.includes('red')) {
      toast.error(message);
    } else if (lower === 'sin cambios') {
      toast.push('Sin cambios', 'info', 'No había nada nuevo que guardar.');
    } else if (lower === 'guardado' || lower.includes('guardado')) {
      toast.success('Cambios guardados');
    } else {
      toast.success(message);
    }

    onClear?.();
  }, [message, onClear, toast]);
}
