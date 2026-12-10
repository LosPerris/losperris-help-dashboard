'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useT } from '@/components/I18nProvider';
import { LIMITS, inputClass } from '@/components/ui';
import { Icons } from '@/components/Icons';
import { EMOJI_GROUPS } from '@/lib/emojis';
import { VariablePicker } from '@/components/VariablePicker';
import { createPortal } from 'react-dom';
import { useSmartPosition } from '@/hooks/useSmartPosition';
import { usePresence } from '@/hooks/usePresence';

export type InsertChannel = { id: string; name: string; type: number };
export type InsertRole = { id: string; name: string; color?: number };

/** Campo donde se inserta (guarda el cursor aunque el foco se pierda). */
export type InsertTarget = {
  value: string;
  onChange: (v: string) => void;
  max: number;
  el: HTMLTextAreaElement | HTMLInputElement | null;
  start: number;
  end: number;
};

function roleHex(color?: number) {
  if (!color) return '#99aab5';
  return `#${color.toString(16).padStart(6, '0')}`;
}

export function insertAtCursor(
  value: string,
  token: string,
  max: number,
  el: HTMLTextAreaElement | HTMLInputElement | null,
  range?: { start: number; end: number }
) {
  const start = range?.start ?? el?.selectionStart ?? value.length;
  const end = range?.end ?? el?.selectionEnd ?? value.length;
  const next = `${value.slice(0, start)}${token}${value.slice(end)}`.slice(0, max);
  const caret = Math.min(start + token.length, max);
  requestAnimationFrame(() => {
    if (!el) return;
    el.focus();
    el.setSelectionRange(caret, caret);
  });
  return next;
}

function ToolBtn({
  active,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-expanded={active}
      // Evita quitar el foco del input al pulsar (el cursor se guarda igual en blur).
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
        active ? 'bg-white/12 text-white' : 'text-[var(--lp-muted)] hover:bg-white/[0.08] hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

/** Menú flotante en portal: se abre arriba/abajo e izquierda/derecha según el espacio, nunca se corta. */
function Popover({
  open,
  onClose,
  title,
  children,
  className = '',
  anchorRef,
  preferred = 'up',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  anchorRef: RefObject<HTMLElement | null>;
  preferred?: 'up' | 'down';
}) {
  const root = useRef<HTMLDivElement>(null);
  const { present, state } = usePresence(open, 110);
  const style = useSmartPosition(present, anchorRef, root, { preferred, align: 'end' });
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      // El ancla (botones de la barra) gestiona su propio toggle.
      if (root.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, onClose, anchorRef]);
  if (!present || typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={root}
      style={{ ...style, zIndex: 90 }}
      data-state={state}
      className={`lp-pop flex flex-col overflow-hidden rounded-xl border border-[var(--lp-border-strong)] bg-[var(--lp-panel)] shadow-2xl shadow-black/80 ${
        className.includes('w-') ? className : `w-64 ${className}`
      }`}
    >
      <div className="shrink-0 border-b border-[var(--lp-border)] px-3 py-2 text-[10px] font-semibold tracking-[0.08em] text-[var(--lp-muted)] uppercase">
        {title}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </div>,
    document.body
  );
}

type ToolbarProps = {
  /** Variables permitidas en el campo activo; null = catálogo completo, '' = ninguna. */
  vars: string | null;
  /** Selección corta para "Para este mensaje" y la línea de contexto (p. ej. "Ticket reclamado · Descripción"). */
  recommendedVars?: string;
  contextLabel?: string;
  channels: InsertChannel[];
  roles: InsertRole[];
  /** Abre el menú hacia abajo (barra superior) o hacia arriba (dentro del campo). */
  menuPlacement?: 'up' | 'down';
} & (
  | {
      resolveTarget: () => InsertTarget | null;
      value?: never;
      onChange?: never;
      max?: never;
      inputRef?: never;
    }
  | {
      resolveTarget?: never;
      value: string;
      onChange: (v: string) => void;
      max?: number;
      inputRef: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
    }
);

export function MessageInsertToolbar(props: ToolbarProps) {
  const t = useT();
  const { vars, recommendedVars, contextLabel, channels, roles, menuPlacement = 'up' } = props;
  const [menu, setMenu] = useState<'emoji' | 'channel' | 'role' | null>(null);
  const [varOpen, setVarOpen] = useState(false);
  const [q, setQ] = useState('');
  const [emojiGroup, setEmojiGroup] = useState(EMOJI_GROUPS[0].id);
  const activeEmojis = EMOJI_GROUPS.find((g) => g.id === emojiGroup)?.emojis || EMOJI_GROUPS[0].emojis;
  const anchorRef = useRef<HTMLDivElement>(null);
  const popProps = { anchorRef, preferred: menuPlacement };

  function insert(token: string) {
    if (props.resolveTarget) {
      const t = props.resolveTarget();
      if (!t) return;
      t.onChange(
        insertAtCursor(t.value, token, t.max, t.el, { start: t.start, end: t.end })
      );
      // Actualiza el caret guardado por si insertan otra cosa seguida.
      const next = Math.min(t.start + token.length, t.max);
      t.start = next;
      t.end = next;
    } else {
      props.onChange(
        insertAtCursor(props.value, token, props.max ?? LIMITS.description, props.inputRef.current)
      );
    }
    setMenu(null);
    setQ('');
  }

  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const filteredChannels = textChannels.filter((c) =>
    !q.trim() ? true : c.name.toLowerCase().includes(q.trim().toLowerCase())
  );
  const filteredRoles = roles.filter((r) =>
    !q.trim() ? true : r.name.toLowerCase().includes(q.trim().toLowerCase())
  );

  return (
    <div ref={anchorRef} className="relative flex items-center gap-0.5">
      <ToolBtn
        title={t('builder.insertToolbar.emoji')}
        active={menu === 'emoji'}
        onClick={() => setMenu(menu === 'emoji' ? null : 'emoji')}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M8.5 14.5s1.5 2 3.5 2 3.5-2 3.5-2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="9" cy="10" r="1" fill="currentColor" />
          <circle cx="15" cy="10" r="1" fill="currentColor" />
        </svg>
      </ToolBtn>
      <ToolBtn
        title={t('builder.insertToolbar.mentionChannel')}
        active={menu === 'channel'}
        onClick={() => {
          setQ('');
          setMenu(menu === 'channel' ? null : 'channel');
        }}
      >
        <Icons.hash size={14} />
      </ToolBtn>
      <ToolBtn
        title={t('builder.insertToolbar.mentionRole')}
        active={menu === 'role'}
        onClick={() => {
          setQ('');
          setMenu(menu === 'role' ? null : 'role');
        }}
      >
        <Icons.badge size={14} />
      </ToolBtn>
      <ToolBtn
        title={t('builder.insertToolbar.variables')}
        active={varOpen}
        onClick={() => {
          setMenu(null);
          setVarOpen(true);
        }}
      >
        <span className="font-mono text-[11px] font-semibold">{'{ }'}</span>
      </ToolBtn>

      <Popover
        open={menu === 'emoji'}
        onClose={() => setMenu(null)}
        title={t('builder.insertToolbar.emoji')}
        className="w-80"
        {...popProps}
      >
        <div className="flex h-[280px] flex-col">
          <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--lp-border)] px-2 py-1.5">
            {EMOJI_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                title={g.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setEmojiGroup(g.id)}
                className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  emojiGroup === g.id
                    ? 'bg-white/[0.12] text-white'
                    : 'text-[var(--lp-muted)] hover:bg-white/[0.07] hover:text-[var(--lp-muted)]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-8 content-start gap-0.5 overflow-y-auto p-2">
            {activeEmojis.map((e, i) => (
              <button
                key={`${emojiGroup}-${i}-${e}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                className="flex h-8 w-8 items-center justify-center rounded-md text-base hover:bg-white/[0.12]"
                onClick={() => insert(e)}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </Popover>

      <Popover
        open={menu === 'channel'}
        onClose={() => setMenu(null)}
        title={t('builder.insertToolbar.mentionChannelTitle')}
        className="w-64" {...popProps}
      >
        <div className="p-2">
          <input
            className={`${inputClass} mb-2 border-[var(--lp-border)] bg-lp-surface py-1.5 text-xs`}
            placeholder={t('builder.insertToolbar.searchChannels')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          <div className="max-h-44 space-y-0.5 overflow-y-auto">
            {filteredChannels.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-[var(--lp-muted)]">
                {t('builder.insertToolbar.noChannels')}
              </p>
            )}
            {filteredChannels.slice(0, 40).map((c) => (
              <button
                key={c.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-[var(--lp-text)] hover:bg-white/[0.07]"
                onClick={() => insert(`<#${c.id}>`)}
              >
                <Icons.hash size={13} className="text-[var(--lp-muted)]" />
                <span className="truncate">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      </Popover>

      <Popover
        open={menu === 'role'}
        onClose={() => setMenu(null)}
        title={t('builder.insertToolbar.mentionRoleTitle')}
        className="w-64" {...popProps}
      >
        <div className="p-2">
          <input
            className={`${inputClass} mb-2 border-[var(--lp-border)] bg-lp-surface py-1.5 text-xs`}
            placeholder={t('builder.insertToolbar.searchRoles')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          <div className="max-h-44 space-y-0.5 overflow-y-auto">
            {filteredRoles.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-[var(--lp-muted)]">
                {t('builder.insertToolbar.noRoles')}
              </p>
            )}
            {filteredRoles.slice(0, 40).map((r) => (
              <button
                key={r.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-[var(--lp-text)] hover:bg-white/[0.07]"
                onClick={() => insert(`<@&${r.id}>`)}
              >
                <span className="inline-flex h-4 w-4 shrink-0" style={{ color: roleHex(r.color) }}>
                  <Icons.badge size={13} />
                </span>
                <span className="truncate">{r.name}</span>
              </button>
            ))}
          </div>
        </div>
      </Popover>

      <VariablePicker
        open={varOpen}
        onClose={() => setVarOpen(false)}
        contextVars={vars}
        recommendedVars={recommendedVars}
        contextLabel={contextLabel}
        onPick={(token) => insert(token)}
      />
    </div>
  );
}
