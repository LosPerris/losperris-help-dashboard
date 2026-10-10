'use client';

import { useEffect, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { Icons } from '@/components/Icons';
import {
  PageLoader,
  SectionLoadingProvider,
  useRouteLoading,
  useSectionLoading,
} from '@/components/PageLoader';
import { cachedFetchJson } from '@/lib/clientCache';
import { GuildProvider } from '@/components/GuildContext';
import { UserMenu } from '@/components/UserMenu';

type Guild = { id: string; name: string; iconUrl: string | null };
type Me = { user: { username: string; avatarUrl?: string | null } | null };

const TITLES: Record<string, string> = {
  '': 'Inicio',
  general: 'Ajustes',
  moderation: 'Moderación',
  warn: 'Advertencias',
  antispam: 'Anti-spam',
  logs: 'Logs',
  embeds: 'Personalización',
  tickets: 'Tickets',
  verification: 'Verificación',
  confessions: 'Confesiones',
  tts: 'TTS',
  tempvoice: 'Temp voice',
  ops: 'Auditoría',
  templates: 'Plantillas',
};

function GuildShell({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const pathname = usePathname();
  const guildId = params.guildId as string;
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me['user']>(null);

  const routeLoading = useRouteLoading();
  const sectionLoading = useSectionLoading();
  const loading = routeLoading || sectionLoading;

  useEffect(() => {
    cachedFetchJson<{ guilds: (Guild & { botPresent?: boolean })[] }>('/api/guilds', 120_000)
      .then((d) => setGuilds((d.guilds || []).filter((g) => g.botPresent !== false)))
      .catch(() => undefined);

    cachedFetchJson<Me>('/api/auth/me', 300_000)
      .then((d) => setMe(d.user))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>('aside input[placeholder="Buscar módulos..."]');
        input?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const current = guilds.find((g) => g.id === guildId);
  const segment = pathname.split(`/dashboard/${guildId}`)[1]?.replace(/^\//, '').split('/')[0] || '';
  const title = TITLES[segment] || 'Dashboard';
  const guildCtx = current
    ? { id: current.id, name: current.name, iconUrl: current.iconUrl }
    : { id: guildId, name: 'Servidor', iconUrl: null };

  return (
    <GuildProvider guild={guildCtx}>
    <div className="flex h-dvh overflow-hidden bg-transparent">
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          aria-label="Cerrar menú"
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
        />
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <PageLoader active={loading} />
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.04] bg-[var(--lp-bg-sidebar)] px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-[var(--lp-radius)] border border-white/10 p-1.5 text-zinc-400 md:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label="Abrir menú"
            >
              <Icons.menu size={18} />
            </button>
            <div className="flex items-center gap-2">
              <span className="hidden h-1.5 w-1.5 rounded-full bg-[var(--lp-accent)] sm:inline-block" />
              <span className="text-sm font-medium tracking-tight text-white">{title}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <UserMenu username={me?.username} avatarUrl={me?.avatarUrl} />
          </div>
        </header>

        <main
          className={`lp-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-8 ${
            loading ? 'invisible' : ''
          }`}
        >
          {children}
        </main>
      </div>
    </div>
    </GuildProvider>
  );
}

export default function GuildLayout({ children }: { children: React.ReactNode }) {
  return (
    <SectionLoadingProvider>
      <GuildShell>{children}</GuildShell>
    </SectionLoadingProvider>
  );
}
