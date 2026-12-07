'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { cachedFetchJson, invalidateClientCache } from '@/lib/clientCache';
import { Icons } from '@/components/Icons';
import { FadeImg } from '@/components/FadeImg';

type Row = Record<string, unknown>;
type Person = { name: string; username: string; avatar: string | null };

const TABS = [
  { id: 'warns', label: 'Advertencias', icon: 'alert' as const },
  { id: 'actions', label: 'Acciones', icon: 'badge' as const },
  { id: 'giveaways', label: 'Giveaways', icon: 'spark' as const },
  { id: 'polls', label: 'Encuestas', icon: 'list' as const },
];

const ACTION_LABELS: Record<string, string> = {
  ban: 'Ban',
  unban: 'Unban',
  kick: 'Kick',
  timeout: 'Timeout',
  warn: 'Warn',
  unwarn: 'Unwarn',
};

function parseTime(v: unknown): Date | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v))) {
    const n = Number(v);
    const d = new Date(n < 1e12 ? n * 1000 : n);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDate(v: unknown) {
  const d = parseTime(v);
  if (!d) return '—';
  return d.toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
}

function personLabel(people: Record<string, Person>, id: unknown) {
  const key = String(id || '');
  const p = people[key];
  if (p) return p;
  return { name: key ? `Usuario ${key.slice(-4)}` : 'Desconocido', username: '', avatar: null };
}

function actionLabel(raw: unknown) {
  const key = String(raw || 'acción').toLowerCase();
  return ACTION_LABELS[key] || String(raw || 'Acción');
}

/** Color sutil por tipo (solo texto/icono). */
const ACTION_TONE: Record<string, string> = {
  ban: 'text-red-400',
  kick: 'text-amber-400',
  timeout: 'text-sky-400',
  warn: 'text-[var(--lp-accent)]',
  unban: 'text-emerald-400',
  unwarn: 'text-emerald-400',
};

function actionTone(raw: unknown) {
  return ACTION_TONE[String(raw || '').toLowerCase()] || 'text-[var(--lp-muted)]';
}

function fmtRelative(v: unknown) {
  const d = parseTime(v);
  if (!d) return '—';
  const diff = (d.getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return d.toLocaleDateString('es-ES', { dateStyle: 'medium' });
}

function When({ value }: { value: unknown }) {
  const d = parseTime(value);
  return (
    <time
      dateTime={d ? d.toISOString() : undefined}
      title={fmtDate(value)}
      className="shrink-0 text-[12px] whitespace-nowrap text-[var(--lp-muted-soft)] tabular-nums"
    >
      {fmtRelative(value)}
    </time>
  );
}

function Avatar({ person }: { person: { name: string; avatar: string | null } }) {
  if (person.avatar) {
    return <FadeImg src={person.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--lp-border)] text-xs font-medium text-[var(--lp-muted)]">
      {person.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <Icons.clipboard size={26} className="mb-3 text-[var(--lp-muted-soft)]" />
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">{hint}</p>
    </div>
  );
}

function RowList({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y divide-[var(--lp-border)]">{children}</ul>;
}

const rowCls = 'flex items-start gap-3 px-5 py-3.5 transition hover:bg-[var(--lp-bg-soft)] md:px-6';

function textOf(...vals: unknown[]) {
  return vals.map((v) => String(v ?? '')).join(' ').toLowerCase();
}

export default function OpsPage() {
  const { guildId } = useParams() as { guildId: string };
  const [warnings, setWarnings] = useState<Row[]>([]);
  const [actions, setActions] = useState<Row[]>([]);
  const [giveaways, setGiveaways] = useState<Row[]>([]);
  const [polls, setPolls] = useState<Row[]>([]);
  const [people, setPeople] = useState<Record<string, Person>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('warns');
  const [query, setQuery] = useState('');

  const load = useCallback(
    (fresh = false) => {
      setLoading(true);
      setError(null);
      type OpsResponse = {
        warnings?: Row[];
        actions?: Row[];
        giveaways?: Row[];
        polls?: Row[];
        people?: Record<string, Person>;
      };
      const url = `/api/guilds/${guildId}/ops`;
      if (fresh) invalidateClientCache(url);
      cachedFetchJson<OpsResponse>(url, 60_000)
        .then((data) => {
          setWarnings(data.warnings || []);
          setActions(data.actions || []);
          setGiveaways(data.giveaways || []);
          setPolls(data.polls || []);
          setPeople(data.people || {});
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No se pudo cargar todo'))
        .finally(() => setLoading(false));
    },
    [guildId]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    const name = (id: unknown) => {
      const p = personLabel(people, id);
      return `${p.name} ${p.username}`;
    };
    const match = (t: string) => !q || t.includes(q);
    return {
      warns: warnings
        .slice(0, 40)
        .filter((w) => match(textOf(name(w.user_id), name(w.moderator_id), w.reason))),
      actions: actions
        .slice(0, 40)
        .filter((a) => match(textOf(name(a.user_id), actionLabel(a.type), a.reason))),
      giveaways: giveaways.slice(0, 20).filter((g) => match(textOf(g.prize))),
      polls: polls.slice(0, 20).filter((p) => match(textOf(p.question))),
    };
  }, [q, warnings, actions, giveaways, polls, people]);

  const counts: Record<string, number> = {
    warns: warnings.length,
    actions: actions.length,
    giveaways: giveaways.length,
    polls: polls.length,
  };

  const currentTab = TABS.find((t) => t.id === tab)!;
  const shown = filtered[tab as keyof typeof filtered].length;

  if (loading) return <SectionLoader />;

  const noMatch = (
    <Empty title="Sin resultados" hint={`Nada coincide con «${query.trim()}» en ${currentTab.label.toLowerCase()}.`} />
  );

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Moderación"
        title="Auditoría"
        description="Historial reciente de advertencias, moderación, giveaways y encuestas."
      />

      {error && (
        <p className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-[var(--lp-danger-bg)] px-4 py-3 text-sm text-red-200">
          <Icons.alert size={15} className="shrink-0 text-red-400" />
          {error}
        </p>
      )}

      <div role="tablist" aria-label="Secciones" className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = Icons[t.icon];
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition ${
                active
                  ? 'border-[var(--lp-accent)]/60 text-white'
                  : 'border-[var(--lp-border)] text-[var(--lp-muted)] hover:border-[var(--lp-border-strong)] hover:text-white'
              }`}
            >
              <Icon size={15} className={active ? 'text-[var(--lp-accent)]' : 'text-[var(--lp-muted-soft)]'} />
              <span className="font-medium">{t.label}</span>
              <span className={`text-[12px] tabular-nums ${active ? 'text-[var(--lp-accent)]' : 'text-[var(--lp-muted-soft)]'}`}>
                {counts[t.id]}
              </span>
            </button>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[var(--lp-border)] bg-lp-card">
        <header className="flex flex-col gap-3 border-b border-[var(--lp-border)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">{currentTab.label}</h2>
            <p className="mt-0.5 text-[13px] text-[var(--lp-muted)]">
              {counts[tab]
                ? q
                  ? `${shown} de ${counts[tab]} registros`
                  : `${counts[tab]} registro${counts[tab] === 1 ? '' : 's'} recientes`
                : 'Todavía no hay registros en esta sección.'}
            </p>
          </div>
          <div className="flex w-full overflow-hidden rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] sm:w-72">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Buscar</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar…"
                className="w-full bg-transparent px-3 py-2 text-sm text-[var(--lp-text)] outline-none placeholder:text-[var(--lp-muted-soft)]"
              />
            </label>
            <button
              type="button"
              onClick={() => load(true)}
              aria-label="Recargar"
              title="Recargar"
              className="inline-flex items-center border-l border-[var(--lp-border)] px-3 text-[var(--lp-muted)] transition hover:bg-[var(--lp-bg-soft)] hover:text-[var(--lp-text)]"
            >
              <Icons.reset size={14} />
            </button>
          </div>
        </header>

        {tab === 'warns' &&
          (!warnings.length ? (
            <Empty title="Sin advertencias" hint="Cuando alguien reciba un warn, aparecerá aquí." />
          ) : !filtered.warns.length ? (
            noMatch
          ) : (
            <RowList>
              {filtered.warns.map((w, i) => {
                const user = personLabel(people, w.user_id);
                const mod = personLabel(people, w.moderator_id);
                return (
                  <li key={String(w.id || i)} className={rowCls}>
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 text-sm">
                          <span className="font-medium text-[var(--lp-accent)]">Warn</span>
                          <span className="mx-1.5 text-[var(--lp-muted-soft)]">·</span>
                          <span className="font-medium break-words text-white">{user.name}</span>
                        </span>
                        <When value={w.timestamp} />
                      </div>
                      <p className="mt-0.5 text-[13px] break-words text-[var(--lp-muted)]">
                        {String(w.reason || 'Sin motivo')}
                      </p>
                      {mod.name !== 'Desconocido' && (
                        <p className="mt-1 text-[12px] text-[var(--lp-muted-soft)]">por {mod.name}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </RowList>
          ))}

        {tab === 'actions' &&
          (!actions.length ? (
            <Empty title="Sin acciones" hint="Bans, kicks y timeouts del bot se listan aquí." />
          ) : !filtered.actions.length ? (
            noMatch
          ) : (
            <RowList>
              {filtered.actions.map((a, i) => {
                const user = personLabel(people, a.user_id);
                return (
                  <li key={String(a.id || i)} className={rowCls}>
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 text-sm">
                          <span className={`font-medium ${actionTone(a.type)}`}>{actionLabel(a.type)}</span>
                          <span className="mx-1.5 text-[var(--lp-muted-soft)]">·</span>
                          <span className="font-medium break-words text-white">{user.name}</span>
                        </span>
                        <When value={a.timestamp} />
                      </div>
                      <p className="mt-0.5 text-[13px] break-words text-[var(--lp-muted)]">
                        {String(a.reason || 'Sin motivo')}
                      </p>
                    </div>
                  </li>
                );
              })}
            </RowList>
          ))}

        {tab === 'giveaways' &&
          (!giveaways.length ? (
            <Empty title="Sin giveaways" hint="Los sorteos del servidor aparecerán en esta lista." />
          ) : !filtered.giveaways.length ? (
            noMatch
          ) : (
            <RowList>
              {filtered.giveaways.map((g, i) => (
                <li key={String(g.message_id || i)} className={rowCls}>
                  <Icons.spark size={16} className="mt-0.5 shrink-0 text-[var(--lp-muted-soft)]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 text-sm font-medium break-words text-white">
                        {String(g.prize || `Giveaway ${i + 1}`)}
                      </span>
                      <When value={g.end_time} />
                    </div>
                    <p className={`mt-0.5 text-[12px] font-medium ${g.ended ? 'text-[var(--lp-muted-soft)]' : 'text-emerald-400'}`}>
                      {g.ended ? 'Finalizado' : 'Activo'}
                    </p>
                  </div>
                </li>
              ))}
            </RowList>
          ))}

        {tab === 'polls' &&
          (!polls.length ? (
            <Empty title="Sin encuestas" hint="Las polls registradas por el bot se verán aquí." />
          ) : !filtered.polls.length ? (
            noMatch
          ) : (
            <RowList>
              {filtered.polls.map((p, i) => (
                <li key={String(p.message_id || i)} className={rowCls}>
                  <Icons.list size={16} className="mt-0.5 shrink-0 text-[var(--lp-muted-soft)]" />
                  <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                    <span className="min-w-0 text-sm font-medium break-words text-white">
                      {String(p.question || `Encuesta ${i + 1}`)}
                    </span>
                    <When value={p.created_at} />
                  </div>
                </li>
              ))}
            </RowList>
          ))}
      </section>
    </div>
  );
}
