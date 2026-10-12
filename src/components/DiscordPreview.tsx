'use client';

import { ReactNode } from 'react';
import { useCurrentGuild } from './GuildContext';
import { FadeImg } from './FadeImg';

export type PreviewField = { name: string; value: string; inline?: boolean };

const SAMPLE = {
  user: 'Usuario#0001',
  userId: '123456789012345678',
  mod: 'Moderador#0001',
  reason: 'Motivo de ejemplo',
  count: '1/3',
  duration: '10m',
};

function renderMd(text: string) {
  const parts: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|<@!?\d+>|@\w+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#dbdee1]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`')) {
      parts.push(
        <code key={key++} className="rounded bg-[#1e1f22] px-1 py-0.5 font-mono text-[0.85em] text-[#dbdee1]">
          {token.slice(1, -1)}
        </code>
      );
    } else {
      parts.push(
        <span key={key++} className="rounded bg-[#5865f2]/30 px-0.5 text-[#c9cdfb]">
          {token}
        </span>
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function substitute(text: string, guildName?: string, vars?: Record<string, string>) {
  let out = text;
  const map = { ...SAMPLE, ...vars };
  out = out.replace(/\{\{user\}\}/gi, '@usuario');
  out = out.replace(/\{\{guild\}\}/gi, guildName || 'Servidor');
  out = out.replace(/\{\{reason\}\}/gi, map.reason);
  out = out.replace(/\{\{count\}\}/gi, map.count);
  out = out.replace(/\{\{threshold\}\}/gi, '3');
  out = out.replace(/\{\{duration\}\}/gi, map.duration);
  out = out.replace(/\{\{userId\}\}/gi, map.userId);
  out = out.replace(/\{\{(\w+)\}\}/g, (_, k) => `{${k}}`);
  return out;
}

function GuildIcon({
  src,
  name,
  size,
  rounded = 'full',
}: {
  src?: string | null;
  name?: string;
  size: number;
  rounded?: 'full' | 'md';
}) {
  const cls = rounded === 'full' ? 'rounded-full' : 'rounded-md';
  if (src) {
    return (
      <FadeImg src={src} alt="" width={size} height={size} className={`object-cover ${cls}`} style={{ width: size, height: size }} />
    );
  }
  return (
    <div
      className={`flex items-center justify-center bg-[#5865f2] text-[11px] font-bold text-white ${cls}`}
      style={{ width: size, height: size }}
    >
      {(name || '?').slice(0, 1).toUpperCase()}
    </div>
  );
}

export function DiscordMessagePreview({
  title,
  description,
  color = '#ff6b00',
  fields,
  footer,
  showFooterText = true,
  showFooterIcon = true,
  showThumbnail = true,
  thumbnailUrl,
  imageUrl,
  asEmbed = true,
  botName = 'LosPerris Help',
  buttonLabel,
  showAuthor = false,
  authorName,
  showTimestamp = false,
}: {
  title: string;
  description: string;
  color?: string;
  fields?: PreviewField[];
  footer?: string;
  showFooterText?: boolean;
  showFooterIcon?: boolean;
  showThumbnail?: boolean;
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  asEmbed?: boolean;
  botName?: string;
  buttonLabel?: string;
  showAuthor?: boolean;
  authorName?: string;
  showTimestamp?: boolean;
}) {
  const guild = useCurrentGuild();
  const guildName = guild?.name || 'Servidor';
  const guildIcon = guild?.iconUrl || null;
  const thumbSrc = thumbnailUrl || guildIcon;
  const descLines = substitute(description || 'Descripción del embed', guildName).split('\n');

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--lp-border)] bg-[#313338]">
      <div className="flex items-center gap-2 border-b border-white/5 px-3 py-2">
        <GuildIcon src={guildIcon} name={guildName} size={18} rounded="md" />
        <span className="truncate text-[11px] font-medium text-[var(--lp-muted)]">
          Vista previa · <span className="text-zinc-200">{guildName}</span>
        </span>
      </div>
      <div className="flex gap-3 p-4">
        <div className="relative mt-0.5 h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#1e1f22]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="" className="h-full w-full object-cover" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 leading-none">
            <span className="text-[15px] font-medium text-white">{botName}</span>
            <span className="inline-flex items-center rounded-[3px] bg-[#5865f2] px-1 py-px text-[10px] font-bold tracking-wide text-white uppercase">
              App
            </span>
            <span className="text-xs text-[#949ba4]">Hoy a las 12:00</span>
          </div>

          {!asEmbed ? (
            <div className="mt-1.5 max-w-[520px] space-y-1 text-[15px] leading-[1.375] break-words whitespace-pre-wrap text-[#dbdee1]">
              {title?.trim() && (
                <div className="font-semibold text-white">{substitute(title, guildName)}</div>
              )}
              <div>
                {descLines.map((line, i) => (
                  <span key={i}>
                    {i > 0 && '\n'}
                    {renderMd(line)}
                  </span>
                ))}
              </div>
              {fields &&
                fields.length > 0 &&
                fields.map((f, i) =>
                  f.name === '\u200b' ? null : (
                    <div key={i}>
                      <span className="font-semibold text-white">{f.name}:</span> {renderMd(f.value)}
                    </div>
                  )
                )}
            </div>
          ) : (
            <div className="mt-1.5 max-w-[520px] overflow-hidden rounded-[4px] bg-[#2b2d31]">
              <div className="flex">
                <div className="w-1 shrink-0 self-stretch" style={{ background: color || '#ff6b00' }} />
                <div className="min-w-0 flex-1 p-3 pr-4">
                  <div className="flex gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      {showAuthor && (
                        <div className="flex items-center gap-2">
                          <GuildIcon src={guildIcon} name={guildName} size={20} rounded="full" />
                          <span className="truncate text-[13px] font-semibold text-white">
                            {authorName?.trim() || guildName}
                          </span>
                        </div>
                      )}
                      <div className="text-[15px] font-semibold text-white">{substitute(title || 'Título', guildName)}</div>
                      <div className="text-[13.5px] leading-[1.375] break-words whitespace-pre-wrap text-[#dbdee1]">
                        {descLines.map((line, i) => (
                          <span key={i}>
                            {i > 0 && '\n'}
                            {renderMd(line)}
                          </span>
                        ))}
                      </div>

                      {fields && fields.length > 0 && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {fields.map((f, i) => (
                            <div key={i} className={f.inline === false ? 'sm:col-span-2' : undefined}>
                              <div className="text-[11.5px] font-bold text-white">{f.name}</div>
                              <div className="text-[13px] leading-snug whitespace-pre-wrap text-[#dbdee1]">
                                {renderMd(f.value)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                    </div>

                    {showThumbnail && (
                      <div className="hidden h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#1e1f22] sm:block">
                        {thumbnailUrl ? (
                          <FadeImg src={thumbnailUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <GuildIcon src={thumbSrc} name={guildName} size={64} rounded="md" />
                        )}
                      </div>
                    )}
                  </div>
                  {imageUrl && (
                    <div className="mt-3 overflow-hidden rounded-md">
                      <FadeImg src={imageUrl} alt="" className="max-h-56 w-full object-cover" />
                    </div>
                  )}
                  {(showFooterText || showFooterIcon || showTimestamp) && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#949ba4]">
                      {showFooterIcon && (
                        <GuildIcon src={guildIcon} name={guildName} size={16} rounded="full" />
                      )}
                      {showFooterText && <span>{footer?.trim() || 'Pie del mensaje'}</span>}
                      {showFooterText && showTimestamp && <span className="opacity-60">•</span>}
                      {showTimestamp && <span>Hoy a las 12:00</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {buttonLabel && (
            <div className="mt-2">
              <span className="inline-flex items-center rounded-[3px] bg-[#248046] px-3 py-1.5 text-[13px] font-medium text-white">
                {buttonLabel}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Campos de ejemplo según tipo de acción de moderación. */
export function moderationPreviewFields(kind: string): PreviewField[] {
  switch (kind) {
    case 'warn':
      return [
        { name: 'Usuario', value: `${SAMPLE.user}\n\`${SAMPLE.userId}\`\n@usuario`, inline: true },
        { name: 'Moderador', value: `${SAMPLE.mod}\n@moderador`, inline: true },
        { name: 'Motivo', value: SAMPLE.reason, inline: true },
        { name: 'Advertencias', value: `\`${SAMPLE.count}\``, inline: true },
      ];
    case 'unwarn':
      return [
        { name: 'Usuario', value: `${SAMPLE.user}\n\`${SAMPLE.userId}\``, inline: true },
        { name: 'Moderador', value: SAMPLE.mod, inline: true },
        { name: 'Restantes', value: `\`${SAMPLE.count}\``, inline: true },
        { name: 'Motivo', value: SAMPLE.reason, inline: true },
      ];
    case 'ban':
    case 'kick':
    case 'timeout':
    case 'unban':
      return [
        { name: 'Usuario', value: `${SAMPLE.user}\n\`${SAMPLE.userId}\``, inline: true },
        { name: 'Moderador', value: `${SAMPLE.mod}\n@moderador`, inline: true },
        { name: 'Motivo', value: SAMPLE.reason, inline: false },
      ];
    default:
      return [];
  }
}
