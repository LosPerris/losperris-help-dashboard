'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { Icons } from './Icons';
import { SectionRule } from './ui';
import { usePresence } from '@/hooks/usePresence';
import { useT } from './I18nProvider';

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
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleId = useId();
  const t = useT();
  const { present, state } = usePresence(open, 150);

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

  if (!present) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label={t('common.close')}
        data-state={state}
        className="lp-backdrop absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-state={state}
        className={`lp-dialog lp-sheet relative z-10 flex max-h-[min(90vh,720px)] w-full flex-col overflow-hidden rounded-2xl bg-[var(--lp-panel)] shadow-[var(--lp-float-modal)] ${
          size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-[680px]' : 'max-w-lg'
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
              aria-label={t('common.close')}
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
          <div className="flex flex-wrap items-center justify-end gap-2 bg-[var(--lp-sunken)]/70 px-5 py-3">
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
  confirmLabel,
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
  const t = useT();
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
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={danger ? 'lp-btn-ghost lp-btn-danger' : 'lp-btn-primary'}
          >
            {busy ? t('common.saving') : confirmLabel || t('common.save')}
          </button>
        </>
      }
    />
  );
}
