'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { LIMITS, inputClass } from '@/components/ui';
import { Icons } from '@/components/Icons';
import { EMOJI_GROUPS } from '@/lib/emojis';

const VAR_HINTS: Record<string, string> = {
  user: 'Mención del usuario',
  guild: 'Nombre del servidor',
  reason: 'Motivo de la acción',
  duration: 'Duración del castigo',
  count: 'Nº de advertencias',
  threshold: 'Umbral de auto-ban',
  userId: 'ID del usuario',
};

export type InsertChannel = { id: string; name: string; type: number };
export type InsertRole = { id: string; name: string; color?: number };

function roleHex(color?: number) {
  if (!color) return '#99aab5';
  return `#${color.toString(16).padStart(6, '0')}`;
}

function insertAtCursor(
  value: string,
  token: string,
  max: number,
  el: HTMLTextAreaElement | HTMLInputElement | null
) {
  if (!el) {
    const pad = value && !value.endsWith(' ') && !token.startsWith(' ') ? ' ' : '';
    return `${value}${pad}${token}`.slice(0, max);
  }
  const start = el.selectionStart ?? value.length;
  const end = el.selectionEnd ?? value.length;
  const next = `${value.slice(0, start)}${token}${value.slice(end)}`.slice(0, max);
  const caret = Math.min(start + token.length, max);
  requestAnimationFrame(() => {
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
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
        active ? 'bg-white/12 text-white' : 'text-[var(--lp-muted)] hover:bg-white/[0.08] hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

function Popover({
  open,
  onClose,
  title,
  children,
  className = '',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) onClose();
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={root}
      className={`lp-enter-soft absolute z-50 overflow-hidden rounded-xl border border-[var(--lp-border-strong)] bg-[var(--lp-panel)] shadow-2xl shadow-black/80 ${
        className.includes('w-') ? className : `w-64 ${className}`
      }`}
    >
      <div className="border-b border-[var(--lp-border)] px-3 py-2 text-[10px] font-semibold tracking-[0.08em] text-[var(--lp-muted)] uppercase">
        {title}
      </div>
      {children}
    </div>
  );
}

export function MessageInsertToolbar({
  value,
  onChange,
  max = LIMITS.description,
  inputRef,
  vars,
  channels,
  roles,
}: {
  value: string;
  onChange: (v: string) => void;
  max?: number;
  inputRef: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  vars: string;
  channels: InsertChannel[];
  roles: InsertRole[];
}) {
  const [menu, setMenu] = useState<'emoji' | 'channel' | 'role' | 'var' | null>(null);
  const [q, setQ] = useState('');
  const [emojiGroup, setEmojiGroup] = useState(EMOJI_GROUPS[0].id);
  const tokens = vars.match(/\{\{\w+\}\}/g) || [];
  const activeEmojis = EMOJI_GROUPS.find((g) => g.id === emojiGroup)?.emojis || EMOJI_GROUPS[0].emojis;

  function insert(token: string) {
    onChange(insertAtCursor(value, token, max, inputRef.current));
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
    <div className="relative flex items-center gap-0.5">
      <ToolBtn title="Emoji" active={menu === 'emoji'} onClick={() => setMenu(menu === 'emoji' ? null : 'emoji')}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8.5 14.5s1.5 2 3.5 2 3.5-2 3.5-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="9" cy="10" r="1" fill="currentColor" />
          <circle cx="15" cy="10" r="1" fill="currentColor" />
        </svg>
      </ToolBtn>
      <ToolBtn
        title="Mencionar canal"
        active={menu === 'channel'}
        onClick={() => {
          setQ('');
          setMenu(menu === 'channel' ? null : 'channel');
        }}
      >
        <Icons.hash size={14} />
      </ToolBtn>
      <ToolBtn
        title="Mencionar rol"
        active={menu === 'role'}
        onClick={() => {
          setQ('');
          setMenu(menu === 'role' ? null : 'role');
        }}
      >
        <Icons.badge size={14} />
      </ToolBtn>
      <ToolBtn title="Variables" active={menu === 'var'} onClick={() => setMenu(menu === 'var' ? null : 'var')}>
        <span className="font-mono text-[11px] font-semibold">{'{ }'}</span>
      </ToolBtn>

      <Popover open={menu === 'emoji'} onClose={() => setMenu(null)} title="Emoji" className="right-0 bottom-10 w-80">
        <div className="flex h-[280px] flex-col">
          <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--lp-border)] px-2 py-1.5">
            {EMOJI_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                title={g.label}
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
                className="flex h-8 w-8 items-center justify-center rounded-md text-base hover:bg-white/[0.12]"
                onClick={() => insert(e)}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </Popover>

      <Popover open={menu === 'channel'} onClose={() => setMenu(null)} title="Mencionar un canal" className="right-0 bottom-10 w-64">
        <div className="p-2">
          <input
            className={`${inputClass} mb-2 border-[var(--lp-border)] bg-lp-surface py-1.5 text-xs`}
            placeholder="Buscar canales…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          <div className="max-h-44 space-y-0.5 overflow-y-auto">
            {filteredChannels.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-[var(--lp-muted)]">Sin canales</p>
            )}
            {filteredChannels.slice(0, 40).map((c) => (
              <button
                key={c.id}
                type="button"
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

      <Popover open={menu === 'role'} onClose={() => setMenu(null)} title="Mencionar un rol" className="right-0 bottom-10 w-64">
        <div className="p-2">
          <input
            className={`${inputClass} mb-2 border-[var(--lp-border)] bg-lp-surface py-1.5 text-xs`}
            placeholder="Buscar roles…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          <div className="max-h-44 space-y-0.5 overflow-y-auto">
            {filteredRoles.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-[var(--lp-muted)]">Sin roles</p>
            )}
            {filteredRoles.slice(0, 40).map((r) => (
              <button
                key={r.id}
                type="button"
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

      <Popover open={menu === 'var'} onClose={() => setMenu(null)} title="Variables" className="right-0 bottom-10 w-64">
        <div className="max-h-48 space-y-0.5 overflow-y-auto p-2">
          {tokens.length === 0 && (
            <p className="px-2 py-3 text-center text-xs text-[var(--lp-muted)]">Sin variables</p>
          )}
          {tokens.map((token) => {
            const key = token.replace(/[{}]/g, '');
            return (
              <button
                key={token}
                type="button"
                className="flex w-full flex-col rounded-lg px-2 py-1.5 text-left hover:bg-white/[0.07]"
                onClick={() => insert(token)}
              >
                <code className="font-mono text-xs font-semibold text-[var(--lp-accent)]">{token}</code>
                <span className="text-[10px] text-[var(--lp-muted)]">{VAR_HINTS[key] || key}</span>
              </button>
            );
          })}
        </div>
      </Popover>
    </div>
  );
}
