'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, PageHeader } from '@/components/ui';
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

function Avatar({ person }: { person: { name: string; avatar: string | null } }) {
  if (person.avatar) {
    return <FadeImg src={person.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-xs font-medium text-[var(--lp-text)]">
      {person.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <span className="mb-3 text-[var(--lp-muted)]">
        <Icons.clipboard size={28} />
      </span>
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">{hint}</p>
    </div>
  );
}

function RowList({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y divide-white/[0.06]">{children}</ul>;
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

  const counts: Record<string, number> = {
    warns: warnings.length,
    actions: actions.length,
    giveaways: giveaways.length,
    polls: polls.length,
  };

  const currentTab = TABS.find((t) => t.id === tab)!;

  if (loading) return <SectionLoader />;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Auditoría"
        description="Historial reciente de advertencias, moderación, giveaways y encuestas."
      />

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = Icons[t.icon];
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                active
                  ? 'border-[var(--lp-accent)]/40 bg-[var(--lp-accent)]/10 text-white'
                  : 'border-[var(--lp-border)] bg-lp-surface text-[var(--lp-muted)] hover:border-[var(--lp-border-strong)] hover:text-white'
              }`}
            >
              <Icon size={14} className={active ? 'text-[var(--lp-accent)]' : 'text-[var(--lp-muted)]'} />
              <span className="font-medium">{t.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                  active ? 'bg-white/[0.12] text-[var(--lp-text)]' : 'bg-white/5 text-[var(--lp-muted)]'
                }`}
              >
                {counts[t.id]}
              </span>
            </button>
          );
        })}
      </div>

      <Card
        title={currentTab.label}
        description={
          counts[tab]
            ? `${counts[tab]} registro${counts[tab] === 1 ? '' : 's'} recientes`
            : 'Todavía no hay registros en esta sección.'
        }
        actions={
          <button
            type="button"
            onClick={() => load(true)}
            className="lp-btn-text"
          >
            Recargar
          </button>
        }
      >
        {tab === 'warns' &&
          (warnings.length ? (
            <RowList>
              {warnings.slice(0, 40).map((w, i) => {
                const user = personLabel(people, w.user_id);
                const mod = personLabel(people, w.moderator_id);
                return (
                  <li key={String(w.id || i)} className="flex items-center gap-3 py-3">
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">{user.name}</div>
                      <div className="truncate text-xs text-[var(--lp-muted)]">
                        {String(w.reason || 'Sin motivo')}
                        {mod.name !== 'Desconocido' ? ` · por ${mod.name}` : ''}
                      </div>
                    </div>
                    <time className="shrink-0 text-[11px] text-[var(--lp-muted)]">{fmtDate(w.timestamp)}</time>
                  </li>
                );
              })}
            </RowList>
          ) : (
            <Empty title="Sin advertencias" hint="Cuando alguien reciba un warn, aparecerá aquí." />
          ))}

        {tab === 'actions' &&
          (actions.length ? (
            <RowList>
              {actions.slice(0, 40).map((a, i) => {
                const user = personLabel(people, a.user_id);
                return (
                  <li key={String(a.id || i)} className="flex items-center gap-3 py-3">
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm">
                        <span className="font-medium text-[var(--lp-accent)]">
                          {actionLabel(a.type)}
                        </span>
                        <span className="mx-1.5 text-[var(--lp-muted)]">·</span>
                        <span className="text-white">{user.name}</span>
                      </div>
                      <div className="truncate text-xs text-[var(--lp-muted)]">{String(a.reason || 'Sin motivo')}</div>
                    </div>
                    <time className="shrink-0 text-[11px] text-[var(--lp-muted)]">{fmtDate(a.timestamp)}</time>
                  </li>
                );
              })}
            </RowList>
          ) : (
            <Empty title="Sin acciones" hint="Bans, kicks y timeouts del bot se listan aquí." />
          ))}

        {tab === 'giveaways' &&
          (giveaways.length ? (
            <RowList>
              {giveaways.slice(0, 20).map((g, i) => (
                <li key={String(g.message_id || i)} className="py-3">
                  <div className="text-sm font-medium text-white">
                    {String(g.prize || `Giveaway ${i + 1}`)}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--lp-muted)]">
                    {g.ended ? 'Finalizado' : 'Activo'} · {fmtDate(g.end_time)}
                  </div>
                </li>
              ))}
            </RowList>
          ) : (
            <Empty title="Sin giveaways" hint="Los sorteos del servidor aparecerán en esta lista." />
          ))}

        {tab === 'polls' &&
          (polls.length ? (
            <RowList>
              {polls.slice(0, 20).map((p, i) => (
                <li key={String(p.message_id || i)} className="py-3">
                  <div className="text-sm font-medium text-white">
                    {String(p.question || `Encuesta ${i + 1}`)}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--lp-muted)]">{fmtDate(p.created_at)}</div>
                </li>
              ))}
            </RowList>
          ) : (
            <Empty title="Sin encuestas" hint="Las polls registradas por el bot se verán aquí." />
          ))}
      </Card>
    </div>
  );
}
