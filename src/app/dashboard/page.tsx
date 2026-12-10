'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { TopNav } from '@/components/TopNav';
import { Icons } from '@/components/Icons';
import { StandaloneLoader } from '@/components/PageLoader';
import { FadeImg } from '@/components/FadeImg';
import { cachedFetchJson } from '@/lib/clientCache';
import { BrowserI18n } from '@/components/BrowserI18n';
import { useT } from '@/components/I18nProvider';

type Guild = {
  id: string;
  name: string;
  iconUrl: string | null;
  role: string;
};

type Me = { user: { username: string; avatarUrl?: string | null } | null };

function DashboardGuildsInner() {
  const t = useT();
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [me, setMe] = useState<Me['user']>(null);

  useEffect(() => {
    cachedFetchJson<{ guilds: Guild[] }>('/api/guilds', 120_000)
      .then((d) => {
        setGuilds(d.guilds || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    cachedFetchJson<Me>('/api/auth/me', 300_000)
      .then((d) => {
        if (!d.user) window.location.replace('/');
        else setMe(d.user);
      })
      .catch(() => undefined);
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return guilds;
    return guilds.filter((g) => g.name.toLowerCase().includes(needle));
  }, [guilds, q]);

  return (
    <div className="flex min-h-dvh flex-col">
      <TopNav username={me?.username} avatarUrl={me?.avatarUrl} />

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <StandaloneLoader />
        </div>
      ) : (
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 md:px-6 md:py-14">
          <h1 className="text-center text-3xl font-semibold tracking-tight text-white md:text-4xl">{t('picker.title')}</h1>
          <p className="mt-2 text-center text-sm text-[var(--lp-muted)]">
            {guilds.length === 1 ? t('picker.countOne') : t('picker.countMany', { n: guilds.length })}
          </p>

          <div className="mx-auto mt-8 w-full max-w-md">
            <label className="relative block">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-[var(--lp-muted)]">
                <Icons.search size={16} />
              </span>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('picker.search')}
                aria-label={t('picker.search')}
                className="h-11 w-full rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-bg-elevated)] pr-11 pl-11 text-sm text-white outline-none placeholder:text-[var(--lp-muted-soft)] focus:border-[var(--lp-accent)]/45 [&::-webkit-search-cancel-button]:hidden"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--lp-muted)] hover:text-white"
                  aria-label={t('picker.clearSearch')}
                >
                  ×
                </button>
              )}
            </label>
          </div>

          {error && (
            <p className="mx-auto mt-8 max-w-xl rounded-[var(--lp-radius)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200">
              {error}
            </p>
          )}

          {!error && filtered.length === 0 && (
            <p className="mt-12 text-center text-sm text-[var(--lp-muted)]">
              {guilds.length === 0 ? t('picker.empty') : t('picker.noMatch')}
            </p>
          )}

          {filtered.length > 0 && (
            <div className="lp-stagger mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((g) => (
                <Link
                  key={g.id}
                  href={`/dashboard/${g.id}`}
                  prefetch={false}
                  className="group flex items-center gap-3.5 lp-float lp-float-hover rounded-[var(--lp-radius-lg)] p-3.5"
                >
                  {g.iconUrl ? (
                    <FadeImg src={g.iconUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--lp-raised)] text-base font-semibold text-[var(--lp-muted)]">
                      {g.name.slice(0, 1)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold text-white">{g.name}</div>
                    <div className="mt-0.5 text-xs text-[var(--lp-muted)]">{g.role}</div>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--lp-radius)] text-[var(--lp-muted)] transition group-hover:bg-[var(--lp-nav-active)] group-hover:text-[var(--lp-accent)]">
                    <Icons.arrowRight size={16} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

export default function DashboardGuildsPage() {
  return (
    <BrowserI18n>
      <DashboardGuildsInner />
    </BrowserI18n>
  );
}
