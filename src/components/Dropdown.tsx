'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  'flex w-full items-center gap-2.5 rounded-[var(--lp-radius)] border border-white/[0.06] bg-black px-3 py-2.5 text-left text-sm transition hover:border-white/12 focus:border-[var(--lp-accent)]/50 focus:outline-none';
const panelClass =
  'absolute z-50 mt-2 overflow-hidden rounded-[var(--lp-radius-lg)] border-2 border-[var(--lp-accent)] bg-black shadow-2xl shadow-black/80';
const itemClass = (active: boolean) =>
  `flex w-full items-center gap-2.5 rounded-lg border-l-2 px-2.5 py-2 text-left text-sm transition ${
    active
      ? 'border-[var(--lp-accent)] bg-[var(--lp-nav-active)] font-medium text-white'
      : 'border-transparent text-zinc-300 hover:border-[var(--lp-accent)]/40 hover:bg-white/[0.04]'
  }`;

function useClickOutside(open: boolean, setOpen: (v: boolean) => void) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, setOpen]);
  return root;
}

/** Dropdown unificado con búsqueda opcional y grupos. */
export function SearchableDropdown({
  label,
  subtitle,
  hint,
  value,
  display,
  displaySecondary,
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
  const root = useClickOutside(open, setOpen);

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

  const control = (
    <div className="relative" ref={root}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${triggerClassName || triggerClass} ${open ? 'border-[var(--lp-accent)]' : ''}`}
      >
        {leading && <span className="shrink-0 text-zinc-500">{leading}</span>}
        <span className="min-w-0 flex-1">
          <span className={`block truncate ${value ? 'text-white' : 'text-zinc-500'} ${displaySecondary ? 'text-[13px] font-semibold' : ''}`}>
            {value ? display : placeholder}
          </span>
          {displaySecondary && value && (
            <span className="block truncate text-[11px] text-zinc-500">{displaySecondary}</span>
          )}
        </span>
        <Icons.chevronDown size={14} className={`shrink-0 text-zinc-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className={`${panelClass} w-full`}>
          {searchable && (
            <div className="border-b border-[var(--lp-accent)]/50 p-2">
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-zinc-500">
                  <Icons.search size={14} />
                </span>
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg bg-black/40 py-2 pr-3 pl-8 text-sm text-white outline-none placeholder:text-zinc-500"
                />
              </div>
            </div>
          )}
          <div className="lp-scroll max-h-60 overflow-y-auto p-1">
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
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-zinc-500 uppercase">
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
                      {o.icon && <span className="shrink-0 text-zinc-500">{o.icon}</span>}
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate font-medium ${active ? 'text-white' : ''}`}>{o.primary}</span>
                        {o.secondary && !o.group && (
                          <span className="block truncate text-[10px] text-zinc-500 uppercase">{o.secondary}</span>
                        )}
                        {o.secondary && o.group && (
                          <span className="block truncate text-[11px] text-zinc-500">{o.secondary}</span>
                        )}
                      </span>
                      {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lp-accent)]" />}
                    </button>
                  );
                })}
              </div>
            ))}
            {!filtered.length && <p className="px-3 py-4 text-center text-xs text-zinc-500">Sin resultados</p>}
          </div>
        </div>
      )}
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
}: {
  trigger: ReactNode;
  items: MenuItem[];
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const root = useClickOutside(open, setOpen);

  return (
    <div className="relative" ref={root}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-2 pl-1 transition hover:border-white/20 hover:bg-white/[0.06]"
      >
        {trigger}
        <Icons.chevronDown size={14} className={`mr-0.5 text-zinc-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className={`${panelClass} w-56 ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          <div className="p-1.5">
            {items.map((item) => {
              const className = `flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                item.danger ? 'text-red-300 hover:bg-red-500/10' : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`;
              const content = (
                <>
                  {item.icon && <span className="text-zinc-500">{item.icon}</span>}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.external && (
                    <span className="text-zinc-600">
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
        </div>
      )}
    </div>
  );
}
