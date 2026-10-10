'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type ToastTone = 'success' | 'error' | 'info';

type ToastItem = {
  id: number;
  title: string;
  tone: ToastTone;
};

type ToastApi = {
  push: (title: string, tone?: ToastTone) => void;
  success: (title: string) => void;
  error: (title: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((title: string, tone: ToastTone = 'info') => {
    const id = nextId++;
    setItems((prev) => [...prev.slice(-3), { id, title, tone }]);
    window.setTimeout(() => dismiss(id), 3200);
  }, [dismiss]);

  const api = useMemo<ToastApi>(
    () => ({
      push,
      success: (title) => push(title, 'success'),
      error: (title) => push(title, 'error'),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed right-4 bottom-4 z-[80] flex w-[min(100%-2rem,22rem)] flex-col gap-2"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-[var(--lp-radius)] border px-3.5 py-3 text-sm shadow-lg backdrop-blur-md ${
              t.tone === 'success'
                ? 'border-emerald-500/30 bg-[rgba(6,20,14,0.95)] text-emerald-100'
                : t.tone === 'error'
                  ? 'border-red-500/35 bg-[rgba(30,10,10,0.95)] text-red-100'
                  : 'border-white/10 bg-[rgba(12,12,14,0.95)] text-zinc-100'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="leading-snug">{t.title}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="shrink-0 text-xs text-zinc-500 hover:text-white"
                aria-label="Cerrar"
              >
                ×
              </button>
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

/** Show a toast when `message` changes to a non-empty value. */
export function useToastOnMessage(message: string | null | undefined) {
  const toast = useToast();
  useEffect(() => {
    if (!message) return;
    const lower = message.toLowerCase();
    if (lower.includes('error') || lower.includes('inválid') || lower.includes('fall')) {
      toast.error(message);
      return;
    }
    if (lower === 'sin cambios') {
      toast.push(message, 'info');
      return;
    }
    toast.success(message);
  }, [message, toast]);
}
