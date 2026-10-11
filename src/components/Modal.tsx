'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { Icons } from './Icons';
import { SectionRule } from './ui';

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md';
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Cerrar"
        className="lp-enter-fade absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`lp-enter-soft relative z-10 flex max-h-[min(90vh,720px)] w-full flex-col overflow-hidden rounded-2xl border border-[var(--lp-border-strong)] bg-[var(--lp-panel)] shadow-2xl shadow-black/50 ${
          size === 'sm' ? 'max-w-sm' : 'max-w-lg'
        }`}
      >
        <div className="px-5 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold text-white">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-[var(--lp-muted)]">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--lp-muted)] transition hover:bg-white/[0.08] hover:text-white"
              aria-label="Cerrar"
            >
              <Icons.x size={18} />
            </button>
          </div>
          {children != null && <SectionRule className="mt-3" />}
        </div>
        {children != null && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        )}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--lp-border)] bg-[var(--lp-sunken)] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** Sustituye a `confirm()` con el estilo del dashboard. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={busy ? () => {} : onClose}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="lp-btn-ghost" disabled={busy}>
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={danger ? 'lp-btn-ghost lp-btn-danger' : 'lp-btn-primary'}
          >
            {busy ? 'Un momento…' : confirmLabel}
          </button>
        </>
      }
    />
  );
}
