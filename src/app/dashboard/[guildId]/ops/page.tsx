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
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-zinc-200">
      {person.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <span className="mb-3 text-zinc-500">
        <Icons.clipboard size={28} />
      </span>
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-zinc-400">{hint}</p>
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
      const paths = ['warnings', 'mod-actions', 'giveaways', 'polls'] as const;
      if (fresh) {
        for (const path of paths) invalidateClientCache(`/api/guilds/${guildId}/${path}`);
      }
      Promise.allSettled(paths.map((path) => cachedFetchJson<OpsResponse>(`/api/guilds/${guildId}/${path}`, 60_000)))
        .then((results) => {
          const [warns, actionsData, giveawaysData, pollsData] = results.map((r) =>
            r.status === 'fulfilled' ? r.value : ({} as OpsResponse)
          );
          setWarnings(warns.warnings || []);
          setActions(actionsData.actions || []);
          setGiveaways(giveawaysData.giveaways || []);
          setPolls(pollsData.polls || []);
          setPeople({ ...(warns.people || {}), ...(actionsData.people || {}) });
          const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
          if (failed) setError(failed.reason instanceof Error ? failed.reason.message : 'No se pudo cargar todo');
        })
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
    <div className="mx-auto max-w-3xl space-y-6">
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
                  : 'border-white/10 bg-lp-surface text-zinc-300 hover:border-white/20 hover:text-white'
              }`}
            >
              <Icon size={14} className={active ? 'text-[var(--lp-accent)]' : 'text-zinc-500'} />
              <span className="font-medium">{t.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                  active ? 'bg-white/10 text-zinc-200' : 'bg-white/5 text-zinc-500'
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
                      <div className="truncate text-xs text-zinc-400">
                        {String(w.reason || 'Sin motivo')}
                        {mod.name !== 'Desconocido' ? ` · por ${mod.name}` : ''}
                      </div>
                    </div>
                    <time className="shrink-0 text-[11px] text-zinc-500">{fmtDate(w.timestamp || w.created_at)}</time>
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
                const user = personLabel(people, a.user_id || a.target_id);
                return (
                  <li key={String(a.id || i)} className="flex items-center gap-3 py-3">
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm">
                        <span className="font-medium text-[var(--lp-accent)]">
                          {actionLabel(a.type || a.action_type)}
                        </span>
                        <span className="mx-1.5 text-zinc-600">·</span>
                        <span className="text-white">{user.name}</span>
                      </div>
                      <div className="truncate text-xs text-zinc-400">{String(a.reason || 'Sin motivo')}</div>
                    </div>
                    <time className="shrink-0 text-[11px] text-zinc-500">{fmtDate(a.timestamp || a.created_at)}</time>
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
                <li key={String(g.id || i)} className="py-3">
                  <div className="text-sm font-medium text-white">
                    {String(g.prize || g.title || `Giveaway ${i + 1}`)}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">
                    {String(g.status || '—')} · {fmtDate(g.ends_at || g.created_at)}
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
                <li key={String(p.id || i)} className="py-3">
                  <div className="text-sm font-medium text-white">
                    {String(p.question || p.title || `Encuesta ${i + 1}`)}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">{fmtDate(p.created_at || p.ends_at)}</div>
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
