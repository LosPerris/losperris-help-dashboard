'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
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
  { label: 'Personalización', path: 'custom', icon: 'spark' },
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
      value: antispamOn ? 'Activo' : 'Apagado',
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

  const keyRows = [
    { label: 'Warns públicos', value: warnsPublic ? 'Sí' : 'No', href: 'warn' },
    { label: 'Auto-ban', value: autoBan ? `A los ${autoBanAt} warns` : 'Desactivado', href: 'warn' },
    { label: 'Antispam', value: antispamOn ? 'Activo' : 'Desactivado', href: 'antispam' },
    { label: 'Idioma', value: lang === 'ES' ? 'Español' : 'English', href: 'general' },
  ];

  // Superficie sólida, sin degradados ni brillos (solo borde y fondo del tema).
  const surface = 'rounded-2xl border border-[var(--lp-border)] bg-lp-card';

  return (
    <div className="mx-auto max-w-5xl space-y-6 md:space-y-8">
      <section className={`${surface} p-5 md:p-7`}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {guildIcon ? (
              <FadeImg src={guildIcon} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover md:h-16 md:w-16" />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--lp-border)] text-xl font-semibold text-[var(--lp-muted)] md:h-16 md:w-16">
                {guildName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--lp-accent)] uppercase">Panel del servidor</p>
              <h1 className="mt-0.5 truncate text-2xl font-semibold tracking-tight text-white md:text-[1.75rem]">
                {guildName}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--lp-muted)]">
                <span>Idioma {lang}</span>
                <span aria-hidden className="text-[var(--lp-border-strong)]">·</span>
                <span>Warns {warnsPublic ? 'públicos' : 'privados'}</span>
                <span aria-hidden className="text-[var(--lp-border-strong)]">·</span>
                <span>Auto-ban {autoBan ? `a los ${autoBanAt}` : 'desactivado'}</span>
              </p>
            </div>
          </div>

          <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-2 lg:justify-end">
            {SHORTCUTS.map((s) => {
              const IconCmp = Icons[s.icon];
              return (
                <Link
                  key={s.path}
                  href={`/dashboard/${guildId}/${s.path}`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--lp-border)] px-3 py-2 text-sm text-zinc-300 transition hover:border-[var(--lp-accent)]/50 hover:text-white"
                >
                  <IconCmp size={15} className="text-[var(--lp-accent)]" />
                  {s.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {stats.map((stat) => {
          const IconCmp = Icons[stat.icon];
          return (
            <div key={stat.label} className={`${surface} px-4 py-4`}>
              <div className="flex items-center gap-2 text-[13px] text-[var(--lp-muted)]">
                <IconCmp size={15} className="shrink-0 text-[var(--lp-accent)]" />
                {stat.label}
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-white tabular-nums">{stat.value}</div>
              <div className="mt-1 text-[12px] leading-snug text-[var(--lp-muted)]">{stat.hint}</div>
            </div>
          );
        })}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-white md:text-lg">Módulos</h2>
          <p className="text-[13px] text-[var(--lp-muted)]">Lo más usado</p>
        </div>
        <div className="lp-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const IconCmp = Icons[m.icon];
            return (
              <Link
                key={m.path}
                href={`/dashboard/${guildId}/${m.path}`}
                prefetch={false}
                className={`group flex items-center gap-3.5 ${surface} px-4 py-4 transition hover:border-[var(--lp-accent)]/50`}
              >
                <IconCmp size={20} className="shrink-0 text-[var(--lp-accent)]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{m.label}</span>
                  <span className="mt-0.5 block text-[13px] text-[var(--lp-muted)]">{m.hint}</span>
                </span>
                <Icons.arrowRight
                  size={16}
                  className="shrink-0 text-[var(--lp-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--lp-accent)]"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <section className={`${surface} p-5 md:p-6`}>
        <h2 className="text-base font-semibold text-white md:text-lg">Configuración clave</h2>
        <p className="mt-1 text-[13px] text-[var(--lp-muted)]">Moderación y protección de un vistazo.</p>
        <ul className="mt-4 divide-y divide-[var(--lp-border)] border-t border-[var(--lp-border)]">
          {keyRows.map((row) => (
            <li key={row.label}>
              <Link
                href={`/dashboard/${guildId}/${row.href}`}
                prefetch={false}
                className="group flex items-center justify-between gap-3 py-3 text-sm transition"
              >
                <span className="text-[var(--lp-muted)]">{row.label}</span>
                <span className="flex items-center gap-2 font-medium text-white">
                  {row.value}
                  <Icons.arrowRight
                    size={14}
                    className="text-[var(--lp-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--lp-accent)]"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
