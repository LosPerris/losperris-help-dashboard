'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Field } from './ui';
import { Icons } from './Icons';

export type DropdownOption = {
  id: string;
  primary: string;
  secondary?: string;
  icon?: ReactNode;
  group?: string;
};

const triggerClass =
  'flex w-full items-center gap-2.5 rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-3 py-2.5 text-left text-sm transition hover:border-[var(--lp-border-strong)] focus:border-[var(--lp-accent)]/55 focus:outline-none';
const panelShellClass =
  'lp-enter-soft overflow-hidden rounded-[var(--lp-radius-lg)] border border-[var(--lp-border-strong)] bg-[var(--lp-panel)] shadow-2xl shadow-black/80';
const itemClass = (active: boolean) =>
  `flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
    active
      ? 'bg-[var(--lp-nav-active)] font-medium text-white'
      : 'text-[var(--lp-text)] hover:bg-white/[0.07]'
  }`;

type PanelPos = { top: number; left: number; width: number; maxHeight: number };

function usePortalPanel(open: boolean, triggerRef: React.RefObject<HTMLElement | null>, align: 'left' | 'right' = 'left') {
  const [pos, setPos] = useState<PanelPos | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }

    function place() {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const gap = 8;
      const spaceBelow = window.innerHeight - r.bottom - gap - 12;
      const spaceAbove = r.top - gap - 12;
      const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(160, Math.min(320, openUp ? spaceAbove : spaceBelow));
      const top = openUp ? Math.max(12, r.top - gap - maxHeight) : r.bottom + gap;
      const width = Math.max(r.width, align === 'right' ? 224 : r.width);
      let left = align === 'right' ? r.right - width : r.left;
      left = Math.min(Math.max(8, left), window.innerWidth - width - 8);
      setPos({ top, left, width, maxHeight });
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
    // Capture: scroll inside nested overflow containers (main, modals) doesn't bubble.
    window.addEventListener('scroll', schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [open, triggerRef, align]);

  return { pos, mounted };
}

function useDismiss(
  open: boolean,
  setOpen: (v: boolean) => void,
  triggerRef: React.RefObject<HTMLElement | null>,
  panelRef: React.RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen, triggerRef, panelRef]);
}

/** Dropdown unificado con búsqueda opcional y grupos. */
export function SearchableDropdown({
  label,
  subtitle,
  hint,
  value,
  display,
  displaySecondary,
  iconOnly = false,
  leading,
  placeholder,
  searchPlaceholder = 'Buscar…',
  allowEmpty = false,
  emptyLabel = 'Ninguno',
  searchable = true,
  options,
  onChange,
  bare = false,
  triggerClassName,
}: {
  label?: string;
  subtitle?: string;
  hint?: string;
  value: string;
  display: string;
  displaySecondary?: string;
  iconOnly?: boolean;
  leading?: ReactNode;
  placeholder: string;
  searchPlaceholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  searchable?: boolean;
  options: DropdownOption[];
  onChange: (v: string) => void;
  /** Sin Field wrapper (p.ej. sidebar). */
  bare?: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { pos, mounted } = usePortalPanel(open, triggerRef);
  useDismiss(open, setOpen, triggerRef, panelRef);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return options;
    return options.filter(
      (o) =>
        o.primary.toLowerCase().includes(needle) ||
        (o.secondary || '').toLowerCase().includes(needle) ||
        (o.group || '').toLowerCase().includes(needle)
    );
  }, [options, q]);

  const groups = useMemo(() => {
    const map = new Map<string, DropdownOption[]>();
    for (const o of filtered) {
      const g = o.group || '';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(o);
    }
    return [...map.entries()];
  }, [filtered]);

  const panel =
    open && mounted && pos
      ? createPortal(
          <div
            ref={panelRef}
            className={panelShellClass}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              zIndex: 80,
            }}
          >
            {searchable && (
              <div className="border-b border-[var(--lp-border)] p-2">
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--lp-muted)]">
                    <Icons.search size={14} />
                  </span>
                  <input
                    autoFocus
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full rounded-lg border border-[var(--lp-border)] bg-[var(--lp-sunken)] py-2 pr-3 pl-8 text-sm text-white outline-none placeholder:text-[var(--lp-muted-soft)] focus:border-[var(--lp-accent)]/45"
                  />
                </div>
              </div>
            )}
            <div className="lp-scroll overflow-y-auto p-1" style={{ maxHeight: pos.maxHeight }}>
              {allowEmpty && (
                <button
                  type="button"
                  className={itemClass(!value)}
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                    setQ('');
                  }}
                >
                  <span className={!value ? 'text-[var(--lp-accent)]' : ''}>{emptyLabel}</span>
                </button>
              )}
              {groups.map(([group, items]) => (
                <div key={group || '_'} className={group ? 'mt-1' : undefined}>
                  {group && (
                    <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-[var(--lp-muted)] uppercase">
                      {group}
                    </div>
                  )}
                  {items.map((o) => {
                    const active = value === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        className={itemClass(active)}
                        onClick={() => {
                          onChange(o.id);
                          setOpen(false);
                          setQ('');
                        }}
                      >
                        {o.icon && <span className="shrink-0 text-[var(--lp-muted)]">{o.icon}</span>}
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate font-medium ${active ? 'text-white' : 'text-[var(--lp-text)]'}`}>
                            {o.primary}
                          </span>
                          {o.secondary && !o.group && (
                            <span className="block truncate text-[10px] text-[var(--lp-muted)] uppercase">
                              {o.secondary}
                            </span>
                          )}
                          {o.secondary && o.group && (
                            <span className="block truncate text-[11px] text-[var(--lp-muted)]">{o.secondary}</span>
                          )}
                        </span>
                        {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lp-accent)]" />}
                      </button>
                    );
                  })}
                </div>
              ))}
              {!filtered.length && (
                <p className="px-3 py-4 text-center text-xs text-[var(--lp-muted)]">Sin resultados</p>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  const control = (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${triggerClassName || triggerClass} ${open ? 'border-[var(--lp-accent)]/55' : ''}`}
      >
        {leading && <span className="shrink-0 text-[var(--lp-muted)]">{leading}</span>}
        {!iconOnly && (
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate ${value ? 'text-white' : 'text-[var(--lp-muted-soft)]'} ${displaySecondary ? 'text-[13px] font-semibold' : ''}`}
          >
            {value ? display : placeholder}
          </span>
          {displaySecondary && value && (
            <span className="block truncate text-[11px] text-[var(--lp-muted)]">{displaySecondary}</span>
          )}
        </span>
        )}
        {!iconOnly && (
        <Icons.chevronDown
          size={14}
          className={`shrink-0 text-[var(--lp-muted)] transition ${open ? 'rotate-180' : ''}`}
        />
        )}
      </button>
      {panel}
    </div>
  );

  if (bare) return control;
  if (!label) return control;
  return (
    <Field label={label} subtitle={subtitle} hint={hint}>
      {control}
    </Field>
  );
}

export type MenuItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  external?: boolean;
};

/** Menú tipo perfil (header). */
export function MenuDropdown({
  trigger,
  items,
  align = 'right',
  compact = false,
}: {
  trigger: ReactNode;
  items: MenuItem[];
  align?: 'left' | 'right';
  /** Trigger más chico (p. ej. selector de idioma). */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { pos, mounted } = usePortalPanel(open, triggerRef, align);
  useDismiss(open, setOpen, triggerRef, panelRef);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          compact
            ? `inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] px-1.5 transition hover:border-[var(--lp-border-strong)] hover:bg-[var(--lp-raised)] ${
                open ? 'border-[var(--lp-accent)]/45' : ''
              }`
            : `flex items-center gap-2 rounded-full border border-[var(--lp-border)] bg-[var(--lp-surface)] py-1 pr-2 pl-1 transition hover:border-[var(--lp-border-strong)] hover:bg-[var(--lp-raised)] ${
                open ? 'border-[var(--lp-accent)]/45' : ''
              }`
        }
      >
        {trigger}
        <Icons.chevronDown
          size={compact ? 12 : 14}
          className={`text-[var(--lp-muted)] transition ${compact ? '' : 'mr-0.5'} ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && mounted && pos
        ? createPortal(
            <div
              ref={panelRef}
              className={`${panelShellClass} w-56`}
              style={{
                position: 'fixed',
                top: pos.top,
                left: pos.left,
                width: Math.max(pos.width, 224),
                zIndex: 80,
              }}
            >
              <div className="p-1.5">
                {items.map((item) => {
                  const className = `flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    item.danger
                      ? 'text-red-200 hover:bg-red-500/15'
                      : 'text-[var(--lp-text)] hover:bg-white/[0.07] hover:text-white'
                  }`;
                  const content = (
                    <>
                      {item.icon && (
                        <span className={item.danger ? 'text-red-300' : 'text-[var(--lp-muted)]'}>{item.icon}</span>
                      )}
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.external && (
                        <span className="text-[var(--lp-muted)]">
                          <Icons.external size={12} />
                        </span>
                      )}
                    </>
                  );
                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target={item.external ? '_blank' : undefined}
                        rel={item.external ? 'noreferrer' : undefined}
                        className={className}
                        onClick={() => setOpen(false)}
                      >
                        {content}
                      </a>
                    );
                  }
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={className}
                      onClick={() => {
                        setOpen(false);
                        item.onClick?.();
                      }}
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
