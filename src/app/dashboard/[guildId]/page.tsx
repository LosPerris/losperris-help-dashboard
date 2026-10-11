'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import { Card } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { FadeImg } from '@/components/FadeImg';
import { useCurrentGuild, useGuildLoading } from '@/components/GuildContext';

const MODULES: { label: string; path: string; icon: keyof typeof Icons }[] = [
  { label: 'Tickets', path: 'tickets', icon: 'ticket' },
  { label: 'Verificación', path: 'verification', icon: 'lock' },
  { label: 'Logs', path: 'logs', icon: 'clipboard' },
  { label: 'Anti-spam', path: 'antispam', icon: 'ban' },
  { label: 'TTS', path: 'tts', icon: 'volume' },
  { label: 'Temp voice', path: 'tempvoice', icon: 'mic' },
];

export default function GuildOverviewPage() {
  const { guildId } = useParams() as { guildId: string };
  const current = useCurrentGuild();
  const guildLoading = useGuildLoading();
  const { settings, loading, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const guildName = current?.name || 'servidor';
  const guildIcon = current?.iconUrl || null;

  if (loading || guildLoading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const shortcuts = [
    { label: 'Ajustes', path: 'general' },
    { label: 'Advertencias', path: 'warn' },
    { label: 'Moderación', path: 'moderation' },
    { label: 'Personalización', path: 'embeds' },
  ];

  const stats: { label: string; value: string | number; icon: keyof typeof Icons }[] = [
    { label: 'Canales', value: channels.length, icon: 'hash' },
    { label: 'Roles', value: roles.length, icon: 'users' },
    { label: 'Antispam', value: settings.antispam_enabled ? 'ON' : 'OFF', icon: 'zap' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            {guildIcon ? (
              <FadeImg
                src={guildIcon}
                alt=""
                className="h-14 w-14 rounded-2xl object-cover ring-1 ring-white/10"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0a0a0a] text-lg font-semibold text-zinc-400 ring-1 ring-white/10">
                {guildName.slice(0, 1)}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white md:text-[1.75rem]">
                {guildName}
              </h1>
              <p className="mt-1 text-sm text-[var(--lp-muted)]">
                Idioma {String(settings.guild_language || 'es')}
                {' · '}
                Warns {settings.warn_public ? 'públicos' : 'privados'}
                {' · '}
                Auto-ban {settings.warn_auto_ban ? `@ ${settings.warn_auto_ban_threshold}` : 'off'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {shortcuts.map((s) => (
              <Link
                key={s.path}
                href={`/dashboard/${guildId}/${s.path}`}
                prefetch={false}
                className="rounded-[var(--lp-radius)] border border-white/[0.06] bg-[#050505] px-3 py-1.5 text-[13px] text-zinc-300 transition hover:border-[var(--lp-accent)]/40 hover:text-white"
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((stat) => {
            const IconCmp = Icons[stat.icon];
            return (
              <div
                key={stat.label}
                className="rounded-[var(--lp-radius)] border border-white/[0.04] bg-[#050505] px-3 py-3 sm:px-4"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 sm:text-xs">
                  <IconCmp size={12} />
                  {stat.label}
                </div>
                <div className="mt-1 text-lg font-semibold text-white sm:text-xl">{stat.value}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Empieza por aquí</h2>
        <p className="mt-1 text-sm text-[var(--lp-muted)]">Accesos rápidos a los módulos más usados.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const IconCmp = Icons[m.icon];
            return (
              <Link
                key={m.path}
                href={`/dashboard/${guildId}/${m.path}`}
                prefetch={false}
                className="group flex items-center justify-between rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-bg-card)] px-4 py-4 transition hover:border-[var(--lp-accent)]/40"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lp-accent-soft)] text-[var(--lp-accent)]">
                    <IconCmp size={18} />
                  </span>
                  <span className="font-medium text-white">{m.label}</span>
                </div>
                <span className="text-[var(--lp-muted)] transition group-hover:text-[var(--lp-accent)]">
                  <Icons.arrowRight size={16} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <Card title="Estado rápido">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['Warns públicos', settings.warn_public ? 'Sí' : 'No'],
            ['Auto-ban umbral', String(settings.warn_auto_ban_threshold ?? 3)],
            ['Antispam', settings.antispam_enabled ? 'Activo' : 'Off'],
            ['Idioma', String(settings.guild_language || 'es')],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-[var(--lp-border)] bg-[#0a0a0b] px-4 py-3">
              <div className="text-xs text-[var(--lp-muted)]">{k}</div>
              <div className="mt-1 font-medium text-white">{v}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
