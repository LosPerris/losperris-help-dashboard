'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';

type Row = Record<string, unknown>;

const TABS = [
  { id: 'warns', label: 'Advertencias', icon: 'alert' as const },
  { id: 'actions', label: 'Acciones', icon: 'badge' as const },
  { id: 'giveaways', label: 'Giveaways', icon: 'spark' as const },
  { id: 'polls', label: 'Polls', icon: 'list' as const },
];

function fmtDate(v: unknown) {
  if (!v) return '—';
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('warns');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/guilds/${guildId}/warnings`).then((r) => r.json()),
      fetch(`/api/guilds/${guildId}/mod-actions`).then((r) => r.json()),
      fetch(`/api/guilds/${guildId}/giveaways`).then((r) => r.json()),
      fetch(`/api/guilds/${guildId}/polls`).then((r) => r.json()),
    ])
      .then(([w, m, g, p]) => {
        if (w.error || m.error) setError(w.error || m.error);
        setWarnings(w.warnings || []);
        setActions(m.actions || []);
        setGiveaways(g.giveaways || []);
        setPolls(p.polls || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [guildId]);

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
              <div className="flex items-center gap-2 text-zinc-500">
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
              {warnings.slice(0, 40).map((w, i) => (
                <li key={String(w.id || i)} className="flex flex-col gap-1 bg-[#0a0a0b] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="truncate text-sm text-white">
                      Usuario <span className="font-mono text-zinc-300">{String(w.user_id)}</span>
                    </div>
                    <div className="truncate text-xs text-zinc-500">{String(w.reason || 'Sin motivo')}</div>
                  </div>
                  <div className="shrink-0 text-[11px] text-zinc-600">{fmtDate(w.timestamp || w.created_at)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty label="advertencias" />
          ))}

        {tab === 'actions' &&
          (actions.length ? (
            <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/10">
              {actions.slice(0, 40).map((a, i) => (
                <li key={String(a.id || i)} className="flex flex-col gap-1 bg-[#0a0a0b] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-sm">
                      <span className="font-medium text-[var(--lp-accent)]">
                        {String(a.type || a.action_type || 'acción')}
                      </span>
                      <span className="mx-1.5 text-zinc-600">·</span>
                      <span className="font-mono text-zinc-300">{String(a.user_id || a.target_id)}</span>
                    </div>
                    <div className="truncate text-xs text-zinc-500">{String(a.reason || '—')}</div>
                  </div>
                  <div className="shrink-0 text-[11px] text-zinc-600">{fmtDate(a.timestamp || a.created_at)}</div>
                </li>
              ))}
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
                  <div className="mt-0.5 text-xs text-zinc-500">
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
                  <div className="mt-0.5 text-xs text-zinc-500">{fmtDate(p.created_at || p.ends_at)}</div>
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
