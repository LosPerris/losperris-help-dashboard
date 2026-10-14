'use client';

import { useEffect } from 'react';

function saveBarTone(message: string | null | undefined) {
  if (!message) return 'neutral' as const;
  const lower = message.toLowerCase();
  if (lower.includes('error') || lower.includes('inválid') || lower.includes('fall') || lower.includes('red')) {
    return 'error' as const;
  }
  if (lower === 'sin cambios') return 'info' as const;
  return 'success' as const;
}

function saveBarLabel(message: string | null | undefined, saving: boolean, dirty: boolean) {
  if (saving) return 'Guardando…';
  if (message) {
    const lower = message.toLowerCase();
    if (lower === 'guardado') return 'Cambios guardados';
    if (lower === 'sin cambios') return 'Sin cambios que guardar';
    return message;
  }
  if (dirty) return 'Hay cambios sin guardar';
  return '';
}

export function SaveBar({
  dirty,
  saving,
  message,
  onSave,
  onReset,
  onClearMessage,
}: {
  dirty: boolean;
  saving: boolean;
  message?: string | null;
  onSave: () => void;
  onReset: () => void;
  onClearMessage?: () => void;
}) {
  const tone = saveBarTone(message);

  useEffect(() => {
    if (!message || dirty || saving || tone === 'error') return;
    const t = window.setTimeout(() => onClearMessage?.(), 3200);
    return () => window.clearTimeout(t);
  }, [message, dirty, saving, tone, onClearMessage]);

  if (!dirty && !message && !saving) return null;

  const borderColor =
    tone === 'error' ? 'var(--lp-danger)' : tone === 'success' && !dirty ? 'var(--lp-success)' : 'var(--lp-accent)';
  const textClass =
    tone === 'error'
      ? 'text-red-300'
      : tone === 'success' && !dirty
        ? 'text-emerald-300'
        : 'text-[var(--lp-text)]';
  const saved = tone === 'success' && !dirty && !saving;

  return (
    <div
      key={saved ? `saved-${message}` : 'edit'}
      className={`sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-[var(--lp-radius-lg)] border-2 bg-[var(--lp-bg-card)] px-4 py-3 ${saved ? 'lp-save-pop' : ''}`}
      style={{ borderColor }}
    >
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <span className={`text-sm ${textClass}`}>{saveBarLabel(message, saving, dirty)}</span>
        <div className="flex gap-2">
          {dirty ? (
            <>
              <button type="button" onClick={onReset} className="lp-btn-ghost" disabled={saving}>
                Descartar
              </button>
              <button type="button" onClick={onSave} disabled={saving || !dirty} className="lp-btn-primary">
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </>
          ) : tone === 'error' ? (
            <button type="button" onClick={() => onClearMessage?.()} className="lp-btn-ghost">
              Cerrar
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
