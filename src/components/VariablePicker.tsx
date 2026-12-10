'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '@/components/I18nProvider';
import { Icons } from '@/components/Icons';
import { usePresence } from '@/hooks/usePresence';
import { MESSAGE_VARS, contextVarKeys, getMessageVar } from '@/lib/messageVars';

/** Categorías del panel izquierdo (solo se muestran las que tienen variables en este campo). */
type GroupId = 'rec' | 'people' | 'staff' | 'ticket' | 'moderation' | 'server' | 'time' | 'icons';

const GROUP_DEFS: { id: GroupId; icon: (size: number) => ReactNode }[] = [
  { id: 'people', icon: (s) => <Icons.users size={s} /> },
  { id: 'staff', icon: (s) => <Icons.badge size={s} /> },
  { id: 'ticket', icon: (s) => <Icons.ticket size={s} /> },
  { id: 'moderation', icon: (s) => <Icons.ban size={s} /> },
  { id: 'server', icon: (s) => <Icons.home size={s} /> },
  { id: 'time', icon: (s) => <Icons.clock size={s} /> },
  { id: 'icons', icon: (s) => <Icons.image size={s} /> },
];

/** Alias que el bot sigue aceptando; se ocultan si la variable principal está disponible. */
const ALIASES: Record<string, string> = {
  userId: 'user_id',
  mod: 'moderator',
  member: 'staff',
  claimer: 'staff',
  claimer_name: 'staff_name',
  icon_claimer: 'icon_staff',
  icon_mod: 'icon_moderator',
};

/** Orden dentro de cada grupo: la variable principal primero. */
const ORDER = [
  'user', 'user_name', 'user_tag', 'user_id', 'userId',
  'moderator', 'moderator_mention', 'moderator_name', 'moderator_tag', 'moderator_id', 'mod',
  'staff', 'staff_name', 'staff_tag', 'staff_id', 'staff_role', 'staff_role_name', 'claimer', 'claimer_name', 'member',
  'channel', 'ticket', 'ticket_id', 'asunto', 'descripcion',
  'reason', 'duration', 'count', 'remaining', 'threshold',
  'guild', 'guild_id',
  'timestamp',
  'icon_server', 'icon_user', 'icon_moderator', 'icon_staff', 'icon_staff_role', 'icon_claimer', 'icon_mod',
  'icon_banner', 'icon_trophy', 'icon_gift', 'icon_default_avatar',
];

function groupOf(key: string): GroupId {
  if (key.startsWith('icon_')) return 'icons';
  if (key === 'timestamp' || key === 'duration') return 'time';
  if (key.startsWith('user')) return 'people';
  if (key.startsWith('moderator') || key.startsWith('staff') || key.startsWith('claimer') || key === 'mod' || key === 'member')
    return 'staff';
  if (key.startsWith('guild')) return 'server';
  if (['channel', 'ticket', 'ticket_id', 'asunto', 'descripcion'].includes(key)) return 'ticket';
  return 'moderation';
}

type Item = { key: string; token: string; label: string; description: string; sample?: string; group: GroupId };

function toItem(key: string, t: ReturnType<typeof useT>): Item {
  const v = getMessageVar(key);
  const labelOverride = key === 'user_id' || key === 'userId' ? t('vars.labels.userId') : undefined;
  return {
    key,
    token: `{{${key}}}`,
    label: labelOverride || v?.label || key,
    description: v?.description || t('vars.fallbackDescription'),
    sample: v?.sample,
    group: groupOf(key),
  };
}

function rank(key: string) {
  const i = ORDER.indexOf(key);
  return i === -1 ? ORDER.length : i;
}

/**
 * Selector de variables: categorías a la izquierda, búsqueda y lista ordenada.
 * Inserta `{{clave}}` en el cursor sin tocar el resto del texto.
 */
export function VariablePicker({
  open,
  onClose,
  onPick,
  contextVars = null,
  recommendedVars = '',
  contextLabel = '',
}: {
  open: boolean;
  onClose: () => void;
  onPick: (token: string) => void;
  /** Variables que el bot rellena en este campo. null = catálogo completo; '' = ninguna. */
  contextVars?: string | null;
  /** Selección corta "Para este mensaje" (se abre seleccionada si hay). */
  recommendedVars?: string;
  /** Línea de contexto, p. ej. "Ticket reclamado · Descripción". */
  contextLabel?: string;
}) {
  const t = useT();
  const [section, setSection] = useState<GroupId | 'all'>('all');
  const recKeys = useMemo(() => [...contextVarKeys(recommendedVars || '')], [recommendedVars]);
  const [q, setQ] = useState('');
  const [mounted, setMounted] = useState(false);
  const { present, state: anim } = usePresence(open, 150);
  // Tooltip con el texto completo (portal fijo: no lo recorta el overflow del modal).
  const [tip, setTip] = useState<{ x: number; y: number; title: string; lines: string[] } | null>(null);
  const tipTimer = useRef<number | null>(null);
  const hideTip = useCallback(() => {
    if (tipTimer.current) window.clearTimeout(tipTimer.current);
    tipTimer.current = null;
    setTip(null);
  }, []);
  const showTipLater = useCallback((el: HTMLElement, title: string, lines: string[]) => {
    if (tipTimer.current) window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      setTip({ x: r.left + r.width / 2, y: r.bottom + 6, title, lines: lines.filter(Boolean) });
    }, 500);
  }, []);
  const tipProps = (title: string, lines: string[] = []) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => showTipLater(e.currentTarget, title, lines),
    onMouseLeave: hideTip,
    onFocus: hideTip,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    hideTip();
    if (!open) return;
    setSection(recKeys.length ? 'rec' : 'all');
    setQ('');
    const onKey = (e: KeyboardEvent) => {
      hideTip();
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevBody = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevBody;
    };
  }, [open, onClose, recKeys.length, hideTip]);

  const items = useMemo<Item[]>(() => {
    const keys = contextVars == null ? MESSAGE_VARS.map((v) => v.key) : [...contextVarKeys(contextVars || '')];
    const set = new Set(keys);
    return keys
      .filter((k) => !(ALIASES[k] && set.has(ALIASES[k])))
      .map((k) => toItem(k, t))
      .sort((a, b) => rank(a.key) - rank(b.key));
  }, [contextVars, t]);

  const groups = useMemo(
    () =>
      GROUP_DEFS.map((g) => ({
        ...g,
        label: t(`vars.groups.${g.id}`),
        items: items.filter((i) => i.group === g.id),
      })).filter((g) => g.items.length > 0),
    [items, t]
  );

  const recItems = useMemo(() => {
    const available = new Map(items.map((i) => [i.key, i]));
    return recKeys.map((k) => available.get(k) || available.get(ALIASES[k] || '')).filter((i): i is Item => Boolean(i));
  }, [items, recKeys]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle && section === 'rec') {
      return [
        {
          id: 'rec' as GroupId,
          label: t('vars.picker.forThisMessage'),
          icon: (s: number) => <Icons.star size={s} />,
          items: recItems,
        },
      ];
    }
    // La búsqueda siempre recorre todas las variables del campo.
    return groups
      .filter((g) => needle || section === 'all' || g.id === section)
      .map((g) => ({
        ...g,
        items: needle
          ? g.items.filter(
              (v) =>
                v.key.toLowerCase().includes(needle) ||
                v.label.toLowerCase().includes(needle) ||
                v.description.toLowerCase().includes(needle)
            )
          : g.items,
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, section, q, recItems, t]);

  if (!present || !mounted) return null;

  const sideBtn = (activeNow: boolean) =>
    `flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition ${
      activeNow ? 'bg-[var(--lp-accent-soft)] text-white' : 'text-[var(--lp-muted)] hover:bg-white/[0.06] hover:text-white'
    }`;

  return createPortal(
    <div
      data-lp-var-picker
      className="flex items-end justify-center overflow-hidden p-3 sm:items-center sm:p-6"
      style={{ position: 'fixed', inset: 0, zIndex: 2147483646 }}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      {/* Fondo semitransparente: la página sigue visible detrás. */}
      <button
        type="button"
        aria-label={t('common.close')}
        data-state={anim}
        className="lp-backdrop absolute inset-0 cursor-default backdrop-blur-[2px]"
        style={{ backgroundColor: 'var(--lp-overlay)' }}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('vars.picker.ariaLabel')}
        data-state={anim}
        className="lp-dialog lp-sheet relative z-10 flex h-[min(80vh,560px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--lp-border-strong)] shadow-[var(--lp-float-modal)]"
        style={{ backgroundColor: 'var(--lp-panel)' }}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--lp-border)] px-4 py-3">
          <div>
            <h2 className="text-base font-semibold text-white">{t('vars.picker.title')}</h2>
            <p className="mt-0.5 text-xs text-[var(--lp-muted)]">
              {contextLabel ? `${contextLabel} · ` : ''}
              {t('vars.picker.insertedAtCursor')}
            </p>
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

        <div className="border-b border-[var(--lp-border)] px-4 py-2.5">
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--lp-muted)]">
              <Icons.search size={14} />
            </span>
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('vars.picker.search')}
              className="lp-input text-sm"
              // .lp-input fija el padding sin capa y gana a las utilidades de Tailwind: se fuerza aquí.
              style={{ paddingTop: 8, paddingBottom: 8, paddingLeft: 36, paddingRight: 12 }}
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          <nav className="flex w-[148px] shrink-0 flex-col gap-0.5 overflow-y-auto overscroll-contain border-r border-[var(--lp-border)] p-2 sm:w-[168px]">
            <button
              type="button"
              onClick={() => setSection('all')}
              className={sideBtn(section === 'all')}
              {...tipProps(t('vars.picker.all'))}
            >
              <span className="flex-1">{t('vars.picker.all')}</span>
              <span className="text-[11px] tabular-nums opacity-60">{items.length}</span>
            </button>
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSection(g.id)}
                className={sideBtn(section === g.id)}
                {...tipProps(g.label, [t('vars.picker.varCount', { n: g.items.length })])}
              >
                <span className="opacity-70">{g.icon(14)}</span>
                <span className="flex-1 truncate">{g.label}</span>
                <span className="text-[11px] tabular-nums opacity-60">{g.items.length}</span>
              </button>
            ))}
            {recItems.length > 0 && (
              <>
                <div className="my-1 h-px bg-[var(--lp-border)]" />
                <button
                  type="button"
                  onClick={() => setSection('rec')}
                  className={sideBtn(section === 'rec' && !q.trim())}
                  {...tipProps(t('vars.picker.forThisMessage'), [
                    contextLabel,
                    t('vars.picker.forThisMessageHint'),
                  ])}
                >
                  <span className="opacity-70">
                    <Icons.star size={14} />
                  </span>
                  <span className="flex-1 truncate">{t('vars.picker.forThisMessage')}</span>
                  <span className="text-[11px] tabular-nums opacity-60">{recItems.length}</span>
                </button>
              </>
            )}
          </nav>

          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2" onScroll={hideTip}>
            {visible.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-[var(--lp-muted)]">
                {contextVars === '' ? t('vars.picker.noVarsInField') : t('vars.picker.noResults')}
              </p>
            ) : (
              visible.map((g) => (
                <section key={g.id} className="pt-2">
                  <div
                    className="sticky top-0 z-10 flex items-center gap-2 px-2 py-1.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--lp-muted)] uppercase"
                    style={{ backgroundColor: 'var(--lp-panel)' }}
                  >
                    {g.icon(12)}
                    <span>{g.label}</span>
                    <span className="h-px flex-1 bg-[var(--lp-border)]" />
                    <span className="tabular-nums">{g.items.length}</span>
                  </div>
                  <ul className="space-y-0.5">
                    {g.items.map((v) => (
                      <li key={v.key}>
                        <button
                          type="button"
                          onClick={() => {
                            hideTip();
                            onPick(v.token);
                            onClose();
                          }}
                          {...tipProps(v.label, [
                            v.token,
                            v.sample ? t('vars.picker.becomesSample', { sample: v.sample }) : '',
                            v.description,
                          ])}
                          className="grid min-h-[52px] w-full py-2 grid-cols-[1.25rem_minmax(0,1fr)_9.5rem] items-center gap-3 rounded-xl px-3 text-left transition hover:bg-white/[0.07]"
                        >
                          <span className="flex justify-center text-[var(--lp-muted)]">
                            {(groups.find((x) => x.id === v.group) || g).icon(15)}
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-white">{v.label}</span>
                              {(section === 'all' || g.id === 'rec') && (
                                <span className="shrink-0 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-[var(--lp-muted)]">
                                  {groups.find((x) => x.id === v.group)?.label}
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug break-words text-[var(--lp-muted)]">
                              {v.sample && <span className="text-zinc-300">→ {v.sample} · </span>}
                              {v.description}
                            </span>
                          </span>
                          <code className="justify-self-end truncate rounded-md border border-[var(--lp-accent)]/30 bg-[var(--lp-accent-soft)] px-2 py-1 font-mono text-[11px] font-semibold text-[var(--lp-accent-hover)]">
                            {v.token}
                          </code>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </div>
      </div>
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed max-w-[320px] -translate-x-1/2 rounded-lg border border-[var(--lp-border-strong)] px-3 py-2 text-[12px] leading-snug shadow-[var(--lp-float-modal)]"
          style={{
            left: Math.min(Math.max(tip.x, 170), window.innerWidth - 170),
            top: Math.min(tip.y, window.innerHeight - 120),
            zIndex: 2147483647,
            backgroundColor: 'var(--lp-raised)',
          }}
        >
          <div className="font-semibold text-white">{tip.title}</div>
          {tip.lines.map((l, i) => (
            <div key={i} className={l.startsWith('{{') ? 'mt-0.5 font-mono text-[var(--lp-accent-hover)]' : 'mt-0.5 text-[var(--lp-muted)]'}>
              {l}
            </div>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
