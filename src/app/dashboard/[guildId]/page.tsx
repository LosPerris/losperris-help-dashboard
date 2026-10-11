'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import { Card, SectionRule } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { FadeImg } from '@/components/FadeImg';
import { useCurrentGuild, useGuildLoading } from '@/components/GuildContext';

const MODULES: {
  label: string;
  path: string;
  icon: keyof typeof Icons;
  hint: string;
}[] = [
  { label: 'Tickets', path: 'tickets', icon: 'ticket', hint: 'Paneles y soporte' },
  { label: 'Verificación', path: 'verification', icon: 'lock', hint: 'Captcha y roles' },
  { label: 'Logs', path: 'logs', icon: 'clipboard', hint: 'Auditoría del servidor' },
  { label: 'Anti-spam', path: 'antispam', icon: 'ban', hint: 'Límites y mute' },
  { label: 'TTS', path: 'tts', icon: 'volume', hint: 'Lectura en voz' },
  { label: 'Temp voice', path: 'tempvoice', icon: 'mic', hint: 'Salas temporales' },
];

const SHORTCUTS: { label: string; path: string; icon: keyof typeof Icons }[] = [
  { label: 'Ajustes', path: 'general', icon: 'settings' },
  { label: 'Advertencias', path: 'warn', icon: 'badge' },
  { label: 'Moderación', path: 'moderation', icon: 'ban' },
  { label: 'Personalización', path: 'embeds', icon: 'spark' },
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

  const lang = String(settings.guild_language || 'es').toUpperCase();
  const warnsPublic = Boolean(settings.warn_public);
  const autoBan = Boolean(settings.warn_auto_ban);
  const autoBanAt = Number(settings.warn_auto_ban_threshold ?? 3);
  const antispamOn = Boolean(settings.antispam_enabled);
  const hasVerification = Boolean(settings.verification_channel && settings.verification_role);

  const stats: { label: string; value: string; hint: string; icon: keyof typeof Icons }[] = [
    {
      label: 'Canales',
      value: String(channels.length),
      hint: 'Texto, voz y categorías',
      icon: 'hash',
    },
    {
      label: 'Roles',
      value: String(roles.length),
      hint: 'Roles del servidor',
      icon: 'users',
    },
    {
      label: 'Antispam',
      value: antispamOn ? 'Activo' : 'Off',
      hint: antispamOn ? 'Protección encendida' : 'Desactivado',
      icon: 'zap',
    },
    {
      label: 'Verificación',
      value: hasVerification ? 'Lista' : 'Pendiente',
      hint: hasVerification ? 'Canal y rol configurados' : 'Falta configurar',
      icon: 'lock',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="lp-card px-6 py-6 md:px-8 md:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {guildIcon ? (
              <FadeImg
                src={guildIcon}
                alt=""
                className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-white/15"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0a0a0a] text-xl font-semibold text-zinc-300 ring-1 ring-white/10">
                {guildName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[12px] font-semibold tracking-[0.06em] text-zinc-400 uppercase">
                Panel del servidor
              </p>
              <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-white md:text-[1.85rem]">
                {guildName}
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-lg border border-white/10 bg-lp-surface px-2.5 py-1 text-xs text-zinc-300">
                  Idioma {lang}
                </span>
                <span className="rounded-lg border border-white/10 bg-lp-surface px-2.5 py-1 text-xs text-zinc-300">
                  Warns {warnsPublic ? 'públicos' : 'privados'}
                </span>
                <span className="rounded-lg border border-white/10 bg-lp-surface px-2.5 py-1 text-xs text-zinc-300">
                  Auto-ban {autoBan ? `@ ${autoBanAt}` : 'off'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            {SHORTCUTS.map((s) => {
              const IconCmp = Icons[s.icon];
              return (
                <Link
                  key={s.path}
                  href={`/dashboard/${guildId}/${s.path}`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-lp-surface px-3 py-2 text-sm text-zinc-300 transition hover:border-[var(--lp-accent)]/40 hover:text-white"
                >
                  <IconCmp size={14} className="text-[var(--lp-accent)]" />
                  {s.label}
                </Link>
              );
            })}
          </div>
        </div>
        <SectionRule className="mt-6" />
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((stat) => {
            const IconCmp = Icons[stat.icon];
            return (
              <div
                key={stat.label}
                className="rounded-xl border border-white/[0.07] bg-lp-surface px-3.5 py-3"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                  <IconCmp size={12} className="text-[var(--lp-accent)]" />
                  {stat.label}
                </div>
                <div className="mt-1.5 text-xl font-semibold tracking-tight text-white">{stat.value}</div>
                <div className="mt-0.5 text-[11px] text-zinc-500">{stat.hint}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight text-white">Módulos</h2>
          <p className="mt-1 text-sm text-zinc-300">Accesos rápidos a lo más usado.</p>
          <SectionRule className="mt-3" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const IconCmp = Icons[m.icon];
            return (
              <Link
                key={m.path}
                href={`/dashboard/${guildId}/${m.path}`}
                prefetch={false}
                className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-lp-raised px-4 py-4 transition hover:border-[var(--lp-accent)]/35 hover:bg-lp-raised-hover"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--lp-accent)]/15 text-[var(--lp-accent)] transition group-hover:bg-[var(--lp-accent)]/25">
                  <IconCmp size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{m.label}</span>
                  <span className="mt-0.5 block text-xs text-zinc-400">{m.hint}</span>
                </span>
                <Icons.arrowRight
                  size={16}
                  className="shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-[var(--lp-accent)]"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <Card title="Configuración clave" description="Resumen de moderación y protección.">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              label: 'Warns públicos',
              value: warnsPublic ? 'Sí' : 'No',
              href: 'warn',
            },
            {
              label: 'Auto-ban',
              value: autoBan ? `Umbral ${autoBanAt}` : 'Desactivado',
              href: 'warn',
            },
            {
              label: 'Antispam',
              value: antispamOn ? 'Activo' : 'Off',
              href: 'antispam',
            },
            {
              label: 'Idioma',
              value: lang === 'ES' ? 'Español' : 'English',
              href: 'general',
            },
          ].map((row) => (
            <Link
              key={row.label}
              href={`/dashboard/${guildId}/${row.href}`}
              prefetch={false}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-lp-surface px-4 py-3.5 transition hover:border-white/20"
            >
              <div>
                <div className="text-xs text-zinc-400">{row.label}</div>
                <div className="mt-1 text-sm font-medium text-white">{row.value}</div>
              </div>
              <Icons.arrowRight size={14} className="text-zinc-600" />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
