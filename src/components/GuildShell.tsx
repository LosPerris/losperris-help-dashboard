'use client';

import { useEffect, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Icons } from './Icons';
import { cachedFetchJson } from '@/lib/clientCache';
import { GuildProvider } from './GuildContext';
import { I18nProvider, useT } from './I18nProvider';
import { LocaleSwitch } from './LocaleSwitch';
import { SectionLoader } from './PageLoader';
import { UserMenu } from './UserMenu';

type Guild = { id: string; name: string; iconUrl: string | null };
type Me = { user: { username: string; avatarUrl?: string | null; isOwner?: boolean } | null };

const TITLE_KEYS: Record<string, string> = {
  '': 'titles.home',
  general: 'titles.general',
  moderation: 'titles.moderation',
  warn: 'titles.warn',
  antispam: 'titles.antispam',
  raid: 'titles.raid',
  logs: 'titles.logs',
  custom: 'titles.custom',
  tickets: 'titles.tickets',
  transcripts: 'titles.transcripts',
  verification: 'titles.verification',
  autorole: 'titles.autorole',
  selfroles: 'titles.selfroles',
  suggestions: 'titles.suggestions',
  welcome: 'titles.welcome',
  confessions: 'titles.confessions',
  tts: 'titles.tts',
  tempvoice: 'titles.tempvoice',
  ops: 'titles.ops',
  templates: 'titles.templates',
  invites: 'titles.invites',
  changelog: 'titles.changelog',
  appeals: 'titles.appeals',
  applications: 'titles.applications',
};

function GuildShellInner({
  children,
  guildId,
  guilds,
  guildsLoading,
  me,
  query,
  setQuery,
  open,
  setOpen,
  collapsed,
  toggleCollapsed,
  desktop,
  pendingHref,
  setPendingHref,
}: {
  children: React.ReactNode;
  guildId: string;
  guilds: Guild[];
  guildsLoading: boolean;
  me: Me['user'];
  query: string;
  setQuery: (v: string) => void;
  open: boolean;
  setOpen: (v: boolean | ((p: boolean) => boolean)) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  desktop: boolean;
  pendingHref: string | null;
  setPendingHref: (v: string | null) => void;
}) {
  const pathname = usePathname();
  const t = useT();
  const current = guilds.find((g) => g.id === guildId);
  const shownPath = pendingHref ?? pathname;
  const segment = shownPath.split(`/dashboard/${guildId}`)[1]?.replace(/^\//, '').split('/')[0] || '';
  const titleKey = TITLE_KEYS[segment];
  const title = titleKey ? t(titleKey) : t('titles.dashboard');
  const navigating = pendingHref != null && pendingHref !== pathname;
  const guildCtx = current
    ? { id: current.id, name: current.name, iconUrl: current.iconUrl }
    : { id: guildId, name: t('common.server'), iconUrl: null };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>('aside input[data-lp-module-search]');
        input?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <GuildProvider guild={guildCtx} loading={guildsLoading}>
      <div data-app-shell className="flex h-dvh overflow-hidden bg-transparent">
        {open && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
            aria-label={t('common.closeMenu')}
            onClick={() => setOpen(false)}
          />
        )}

        <div
          className={`fixed inset-y-0 left-0 z-50 h-dvh transition-transform duration-200 md:static md:z-auto md:translate-x-0 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar
            guildId={guildId}
            guildName={current?.name}
            guildIcon={current?.iconUrl}
            guilds={guilds}
            query={query}
            onQuery={setQuery}
            isOwner={Boolean(me?.isOwner)}
            collapsed={collapsed && desktop}
            pendingHref={pendingHref}
            onNavigate={setPendingHref}
          />
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center justify-between bg-[var(--lp-bg-sidebar)] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.9)] px-4 md:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-[var(--lp-radius)] border border-[var(--lp-border)] p-1.5 text-[var(--lp-muted)] md:hidden"
                onClick={() => setOpen((v) => !v)}
                aria-label={t('common.openMenu')}
              >
                <Icons.menu size={18} />
              </button>
              <button
                type="button"
                className="hidden items-center justify-center rounded-[var(--lp-radius)] border border-[var(--lp-border)] p-1.5 text-[var(--lp-muted)] hover:text-white md:inline-flex"
                onClick={toggleCollapsed}
                aria-pressed={collapsed}
                aria-label={collapsed ? t('common.expandMenu') : t('common.collapseMenu')}
                title={collapsed ? t('common.expandMenu') : t('common.collapseMenu')}
              >
                <Icons.menu size={18} />
              </button>
              <div className="flex items-center gap-2">
                <span className="hidden h-1.5 w-1.5 rounded-full bg-[var(--lp-accent)] sm:inline-block" />
                <span className="text-sm font-medium tracking-tight text-white">{title}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LocaleSwitch />
              <UserMenu username={me?.username} avatarUrl={me?.avatarUrl} />
            </div>
          </header>

          <main
            key={pathname}
            className="lp-enter-fade lp-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-8"
          >
            {navigating ? <SectionLoader /> : children}
          </main>
        </div>
      </div>
    </GuildProvider>
  );
}

export function GuildShell({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const guildId = params.guildId as string;
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [guildsLoading, setGuildsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(true);
  const [me, setMe] = useState<Me['user']>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem('lp-sidebar-collapsed') === '1');
    const mq = window.matchMedia('(min-width: 768px)');
    const apply = () => setDesktop(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem('lp-sidebar-collapsed', next ? '1' : '0');
      return next;
    });
  }

  useEffect(() => {
    let cancel = false;
    setGuildsLoading(true);
    cachedFetchJson<{ guilds: (Guild & { botPresent?: boolean })[] }>('/api/guilds', 120_000)
      .then((d) => {
        if (!cancel) setGuilds((d.guilds || []).filter((g) => g.botPresent !== false));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancel) setGuildsLoading(false);
      });

    cachedFetchJson<Me>('/api/auth/me', 300_000)
      .then((d) => {
        if (!d.user) {
          window.location.replace('/');
          return;
        }
        if (!cancel) setMe(d.user);
      })
      .catch(() => undefined);

    return () => {
      cancel = true;
    };
  }, []);

  return (
    <I18nProvider>
      <GuildShellInner
        guildId={guildId}
        guilds={guilds}
        guildsLoading={guildsLoading}
        me={me}
        query={query}
        setQuery={setQuery}
        open={open}
        setOpen={setOpen}
        collapsed={collapsed}
        toggleCollapsed={toggleCollapsed}
        desktop={desktop}
        pendingHref={pendingHref}
        setPendingHref={setPendingHref}
      >
        {children}
      </GuildShellInner>
    </I18nProvider>
  );
}
