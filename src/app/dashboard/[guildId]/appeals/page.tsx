'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { FadeImg } from '@/components/FadeImg';
import { useLocale, useT } from '@/components/I18nProvider';
import { cachedFetchJson, invalidateClientCache } from '@/lib/clientCache';

type Appeal = {
  id: string;
  userId: string;
  reason: string;
  at: number;
  status: 'pending' | 'approved' | 'denied';
};

type Person = { name: string; username: string; avatar: string | null };

export default function AppealsPage() {
  const { guildId } = useParams() as { guildId: string };
  const t = useT();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? 'en-US' : 'es-ES';
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [people, setPeople] = useState<Record<string, Person>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await cachedFetchJson<{ appeals: Appeal[]; people?: Record<string, Person> }>(
        `/api/guilds/${guildId}/appeals`,
        15_000
      );
      setAppeals(data.appeals || []);
      if (data.people) setPeople(data.people);
    } catch {
      setError(t('appeals.loadError'));
    } finally {
      setLoading(false);
    }
  }, [guildId, t]);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(id: string, status: 'approved' | 'denied') {
    setBusyId(id);
    try {
      const res = await fetch(`/api/guilds/${guildId}/appeals`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const data = (await res.json()) as { appeals?: Appeal[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'failed');
      setAppeals(data.appeals || []);
      invalidateClientCache(`/api/guilds/${guildId}/appeals`);
    } catch {
      setError(t('appeals.actionError'));
    } finally {
      setBusyId(null);
    }
  }

  const fmtDate = (at: number) =>
    new Date(at).toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' });

  if (loading) return <SectionLoader />;
  if (error && !appeals.length) return <p className="text-red-300">{error}</p>;

  const pending = appeals.filter((a) => a.status === 'pending');
  const resolved = appeals.filter((a) => a.status !== 'pending');

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader kicker={t('appeals.kicker')} title={t('appeals.title')} description={t('appeals.description')} />

      {error ? <p className="text-sm text-amber-300">{error}</p> : null}

      <section className="rounded-[var(--lp-radius-lg)] border border-[var(--lp-border)] bg-[var(--lp-surface)]">
        <div className="border-b border-[var(--lp-border)] px-5 py-3.5 md:px-6">
          <h2 className="text-sm font-semibold text-white">{t('appeals.pending')}</h2>
        </div>
        {pending.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[var(--lp-muted)]">{t('appeals.emptyPending')}</p>
        ) : (
          <ul className="divide-y divide-[var(--lp-border)]">
            {pending.map((a) => {
              const p = people[a.userId];
              return (
                <li key={a.id} className="space-y-3 px-5 py-4 md:px-6">
                  <div className="flex items-start gap-3">
                    {p?.avatar ? (
                      <FadeImg src={p.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--lp-raised)] text-xs font-bold">
                        ?
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white">{p?.name || a.userId}</p>
                      <p className="text-xs text-[var(--lp-muted)]">{fmtDate(a.at)} · {a.userId}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--lp-text)]">{a.reason}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === a.id}
                      onClick={() => resolve(a.id, 'approved')}
                      className="rounded-[var(--lp-radius)] bg-emerald-600/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {t('appeals.approve')}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === a.id}
                      onClick={() => resolve(a.id, 'denied')}
                      className="rounded-[var(--lp-radius)] border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/5 disabled:opacity-50"
                    >
                      {t('appeals.deny')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {resolved.length > 0 ? (
        <section className="rounded-[var(--lp-radius-lg)] border border-[var(--lp-border)] bg-[var(--lp-surface)]">
          <div className="border-b border-[var(--lp-border)] px-5 py-3.5 md:px-6">
            <h2 className="text-sm font-semibold text-white">{t('appeals.history')}</h2>
          </div>
          <ul className="divide-y divide-[var(--lp-border)]">
            {resolved.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                <Icons.clipboard size={16} className={a.status === 'approved' ? 'text-emerald-400' : 'text-red-400'} />
                <p className="min-w-0 flex-1 text-sm text-[var(--lp-muted)]">
                  <span className="text-white">{a.userId}</span> — {t(`appeals.status.${a.status}`)} · {fmtDate(a.at)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}