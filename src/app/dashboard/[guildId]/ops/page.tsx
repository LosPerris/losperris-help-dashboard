'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { cachedFetchJson } from '@/lib/clientCache';
import { Icons } from '@/components/Icons';

type Row = Record<string, unknown>;
type Person = { name: string; username: string; avatar: string | null };

const TABS = [
  { id: 'warns', label: 'Advertencias', icon: 'alert' as const },
  { id: 'actions', label: 'Acciones', icon: 'badge' as const },
  { id: 'giveaways', label: 'Giveaways', icon: 'spark' as const },
  { id: 'polls', label: 'Polls', icon: 'list' as const },
];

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
  return { name: key ? `Usuario ${key}` : 'Desconocido', username: '', avatar: null };
}

function Avatar({ person }: { person: { name: string; avatar: string | null } }) {
  if (person.avatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={person.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-zinc-200">
      {person.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 bg-black/20 px-4 py-12 text-center">
      <span className="text-zinc-600">
        <Icons.clipboard size={28} />
      </span>
      <p className="text-sm text-zinc-400">Sin {label.toLowerCase()} todavía</p>
      <p className="max-w-xs text-xs text-zinc-600">Cuando el bot registre actividad aquí, aparecerá en esta lista.</p>
    </div>
  );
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
  const loaded = useRef<Set<string>>(new Set());

  useEffect(() => {
    loaded.current = new Set();
    setWarnings([]);
    setActions([]);
    setGiveaways([]);
    setPolls([]);
    setPeople({});
  }, [guildId]);

  useEffect(() => {
    if (loaded.current.has(tab)) {
      setLoading(false);
      return;
    }
    const path =
      tab === 'warns' ? 'warnings' : tab === 'actions' ? 'mod-actions' : tab === 'giveaways' ? 'giveaways' : 'polls';
    let cancel = false;
    setLoading(true);
    cachedFetchJson<{
      warnings?: Row[];
      actions?: Row[];
      giveaways?: Row[];
      polls?: Row[];
      people?: Record<string, Person>;
    }>(`/api/guilds/${guildId}/${path}`, 60_000)
      .then((data) => {
        if (cancel) return;
        if (tab === 'warns') {
          setWarnings(data.warnings || []);
          setPeople((prev) => ({ ...prev, ...(data.people || {}) }));
        } else if (tab === 'actions') {
          setActions(data.actions || []);
          setPeople((prev) => ({ ...prev, ...(data.people || {}) }));
        } else if (tab === 'giveaways') {
          setGiveaways(data.giveaways || []);
        } else {
          setPolls(data.polls || []);
        }
        loaded.current.add(tab);
      })
      .catch((e) => {
        if (!cancel) setError(e.message);
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [guildId, tab]);

  const counts: Record<string, number | string> = {
    warns: loaded.current.has('warns') ? warnings.length : '—',
    actions: loaded.current.has('actions') ? actions.length : '—',
    giveaways: loaded.current.has('giveaways') ? giveaways.length : '—',
    polls: loaded.current.has('polls') ? polls.length : '—',
  };

  const currentTab = TABS.find((t) => t.id === tab)!;

  if (loading) return <SectionLoader />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Auditoría"
        description="Historial reciente de advertencias, acciones de moderación, giveaways y polls del servidor."
      />

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TABS.map((t) => {
          const Icon = Icons[t.icon];
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-2xl border px-4 py-3.5 text-left transition ${
                active
                  ? 'border-[var(--lp-accent)]/40 bg-[var(--lp-accent-soft)]'
                  : 'border-white/10 bg-[#0a0a0b] hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2 text-zinc-300">
                <Icon size={14} />
                <span className="text-[11px] font-medium tracking-wide uppercase">{t.label}</span>
              </div>
              <div className={`mt-2 text-2xl font-semibold tabular-nums ${active ? 'text-white' : 'text-zinc-200'}`}>
                {counts[t.id]}
              </div>
            </button>
          );
        })}
      </div>

      <Card title={currentTab.label} description={`Últimos registros · ${counts[tab]} en total`}>
        {tab === 'warns' &&
          (warnings.length ? (
            <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/10">
              {warnings.slice(0, 40).map((w, i) => {
                const user = personLabel(people, w.user_id);
                const mod = personLabel(people, w.moderator_id);
                return (
                  <li key={String(w.id || i)} className="flex items-center gap-3 bg-[#0a0a0b] px-4 py-3">
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-white">{user.name}</div>
                      <div className="truncate text-xs text-zinc-300">
                        {String(w.reason || 'Sin especificar')}
                        {mod.username || mod.name !== 'Desconocido' ? ` · por ${mod.name}` : ''}
                      </div>
                    </div>
                    <time className="shrink-0 text-[11px] text-zinc-400">{fmtDate(w.timestamp || w.created_at)}</time>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty label="advertencias" />
          ))}

        {tab === 'actions' &&
          (actions.length ? (
            <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/10">
              {actions.slice(0, 40).map((a, i) => {
                const user = personLabel(people, a.user_id || a.target_id);
                return (
                  <li key={String(a.id || i)} className="flex items-center gap-3 bg-[#0a0a0b] px-4 py-3">
                    <Avatar person={user} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm">
                        <span className="font-medium text-[var(--lp-accent)]">
                          {String(a.type || a.action_type || 'acción')}
                        </span>
                        <span className="mx-1.5 text-zinc-500">·</span>
                        <span className="text-white">{user.name}</span>
                      </div>
                      <div className="truncate text-xs text-zinc-300">{String(a.reason || 'Sin especificar')}</div>
                    </div>
                    <time className="shrink-0 text-[11px] text-zinc-400">{fmtDate(a.timestamp || a.created_at)}</time>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty label="acciones" />
          ))}

        {tab === 'giveaways' &&
          (giveaways.length ? (
            <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/10">
              {giveaways.slice(0, 20).map((g, i) => (
                <li key={String(g.id || i)} className="bg-[#0a0a0b] px-4 py-3">
                  <div className="text-sm text-white">{String(g.prize || g.title || `Giveaway ${i + 1}`)}</div>
                  <div className="mt-0.5 text-xs text-zinc-300">
                    {String(g.status || '—')} · {fmtDate(g.ends_at || g.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty label="giveaways" />
          ))}

        {tab === 'polls' &&
          (polls.length ? (
            <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/10">
              {polls.slice(0, 20).map((p, i) => (
                <li key={String(p.id || i)} className="bg-[#0a0a0b] px-4 py-3">
                  <div className="text-sm text-white">{String(p.question || p.title || `Poll ${i + 1}`)}</div>
                  <div className="mt-0.5 text-xs text-zinc-300">{fmtDate(p.created_at || p.ends_at)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty label="polls" />
          ))}
      </Card>
    </div>
  );
}
