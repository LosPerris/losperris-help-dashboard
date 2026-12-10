'use client';

import { ReactNode } from 'react';
import { useCurrentGuild } from './GuildContext';
import { FadeImg } from './FadeImg';
import { sampleVarMap } from '@/lib/messageVars';
import { INLINE_MD_RE, parseQuoteBlocks } from '@/lib/discordMarkdown';

export type PreviewField = { name: string; value: string; inline?: boolean };

const SAMPLE = {
  user: 'Usuario#0001',
  userId: '123456789012345678',
  mod: 'Moderador#0001',
  reason: 'Motivo de ejemplo',
  count: '1/3',
  duration: '10m',
};

function renderMd(text: string, keyBase = 'm'): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = new RegExp(INLINE_MD_RE.source, 'g');
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    const k = `${keyBase}-${key++}`;
    if (token.startsWith('***')) {
      parts.push(
        <strong key={k} className="font-semibold text-[#dbdee1] italic">
          {renderMd(token.slice(3, -3), k)}
        </strong>
      );
    } else if (token.startsWith('**')) {
      parts.push(
        <strong key={k} className="font-semibold text-[#dbdee1]">
          {renderMd(token.slice(2, -2), k)}
        </strong>
      );
    } else if (token.startsWith('__')) {
      parts.push(
        <u key={k}>{renderMd(token.slice(2, -2), k)}</u>
      );
    } else if (token.startsWith('~~')) {
      parts.push(
        <s key={k}>{renderMd(token.slice(2, -2), k)}</s>
      );
    } else if (token.startsWith('*') || token.startsWith('_')) {
      parts.push(
        <em key={k}>{renderMd(token.slice(1, -1), k)}</em>
      );
    } else if (token.startsWith('`')) {
      parts.push(
        <code key={k} className="rounded bg-[#1e1f22] px-1 py-0.5 font-mono text-[0.85em] text-[#dbdee1]">
          {token.slice(1, -1)}
        </code>
      );
    } else {
      parts.push(
        <span key={k} className="rounded bg-[#5865f2]/30 px-0.5 text-[#c9cdfb]">
          {token}
        </span>
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function renderRich(text: string): ReactNode {
  return parseQuoteBlocks(text).map((block, bi) => {
    const lines = block.lines.map((line, i) => (
      <span key={i}>
        {i > 0 && '\n'}
        {renderMd(line, `${bi}-${i}`)}
      </span>
    ));
    return block.quote ? (
      <div key={bi} className="flex gap-0">
        <div className="mr-2 w-1 shrink-0 rounded-sm bg-[#4e5058]" />
        <div className="min-w-0 flex-1">{lines}</div>
      </div>
    ) : (
      <div key={bi}>{lines}</div>
    );
  });
}

function substitute(text: string, guildName?: string, vars?: Record<string, string>) {
  const map: Record<string, string> = {
    ...SAMPLE,
    ...sampleVarMap(guildName || 'Servidor'),
    user: '@usuario',
    guild: guildName || 'Servidor',
    threshold: '3',
    moderator: vars?.moderator || vars?.mod || SAMPLE.mod,
    mod: vars?.moderator || vars?.mod || SAMPLE.mod,
    staff: '@Staff',
    asunto: 'Problema con un rol',
    descripcion: 'No me aparece el rol después de verificarme.',
    ...vars,
  };
  return text.replace(/\{\{(\w+)\}\}/gi, (match, key: string) => {
    const k = String(key);
    return map[k] ?? map[k.toLowerCase()] ?? match;
  });
}

function formatPreviewTimestamp() {
  return new Date().toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
}

function packInlineFields(fields: PreviewField[]) {
  const rows: PreviewField[][] = [];
  let row: PreviewField[] = [];
  for (const f of fields) {
    if (f.inline === false) {
      if (row.length) {
        rows.push(row);
        row = [];
      }
      rows.push([f]);
      continue;
    }
    row.push(f);
    if (row.length === 3) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length) rows.push(row);
  return rows;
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

/** Avatar del bot como en Discord (mismo origen que la vista previa). */
export function PreviewBotAvatar({ size = 40 }: { size?: number }) {
  return (
    <div
      className="relative mt-0.5 shrink-0 overflow-hidden rounded-full bg-[#1e1f22]"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.png" alt="" className="h-full w-full object-cover" />
    </div>
  );
}

/** Nombre del bot + insignia APP + hora, como en Discord. */
export function PreviewBotName({ botName = 'LosPerris Help', time = 'Hoy a las 12:00' }: { botName?: string; time?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 leading-none">
      <span className="text-[15px] font-medium text-white">{botName}</span>
      <span className="inline-flex items-center rounded-[3px] bg-[#5865f2] px-1 py-px text-[10px] font-bold tracking-wide text-white uppercase">
        App
      </span>
      <span className="text-xs text-[#949ba4]">{time}</span>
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
  authorIconUrl,
  authorUrl,
  footerIconUrl,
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
  authorIconUrl?: string | null;
  authorUrl?: string | null;
  footerIconUrl?: string | null;
  showTimestamp?: boolean;
}) {
  const guild = useCurrentGuild();
  const guildName = guild?.name || 'Servidor';
  const guildIcon = guild?.iconUrl || null;
  const thumbSrc = thumbnailUrl || guildIcon;
  const authorIcon = authorIconUrl === undefined ? guildIcon : authorIconUrl;
  const footIcon = footerIconUrl === undefined ? guildIcon : footerIconUrl;
  const footerTextShown = showFooterText ? substitute((footer || '').trim(), guildName) : '';
  const footerIconShown = Boolean(footerTextShown) && showFooterIcon && Boolean(footIcon);
  const descText = substitute(description || '', guildName);
  const authorShown = showAuthor && Boolean(authorName?.trim());
  const authorLabel = authorName?.trim() || '';
  const plainEmpty = !title?.trim() && !descText.trim() && !(fields && fields.length);
  const fieldRows = fields?.length ? packInlineFields(fields) : [];

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--lp-border)] bg-[#313338]">
      <div className="flex items-center gap-2 border-b border-white/5 px-3 py-2">
        <GuildIcon src={guildIcon} name={guildName} size={18} rounded="md" />
        <span className="truncate text-[11px] font-medium text-[var(--lp-muted)]">
          Vista previa · <span className="text-zinc-200">{guildName}</span>
        </span>
      </div>
      <div className="flex gap-3 p-4">
        <PreviewBotAvatar />

        <div className="min-w-0 flex-1">
          <PreviewBotName botName={botName} />

          {!asEmbed ? (
            <div className="mt-1.5 max-w-[520px] space-y-1 text-[15px] leading-[1.375] break-words whitespace-pre-wrap text-[#dbdee1]">
              {title?.trim() && (
                <div className="font-semibold text-white">{substitute(title, guildName)}</div>
              )}
              {descText.trim() && <div>{renderRich(descText)}</div>}
              {plainEmpty && (
                <div className="text-[13px] text-[#949ba4] italic">Sin contenido: este mensaje no se enviará.</div>
              )}
              {fields &&
                fields.length > 0 &&
                fields.map((f, i) =>
                  f.name === '\u200b' ? null : (
                    <div key={i}>
                      <span className="font-semibold text-white">{substitute(f.name, guildName)}:</span>{' '}
                      {renderMd(substitute(f.value, guildName))}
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
                      {authorShown && (
                        <div className="flex items-center gap-2">
                          {authorIcon && <GuildIcon src={authorIcon} name={authorLabel} size={20} rounded="full" />}
                          {authorUrl ? (
                            <a
                              href={authorUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate text-[13px] font-semibold text-white hover:underline"
                            >
                              {authorLabel}
                            </a>
                          ) : (
                            <span className="truncate text-[13px] font-semibold text-white">{authorLabel}</span>
                          )}
                        </div>
                      )}
                      {title?.trim() && (
                        <div className="text-[15px] font-semibold text-white">{substitute(title, guildName)}</div>
                      )}
                      {descText.trim() && (
                        <div className="text-[13.5px] leading-[1.375] break-words whitespace-pre-wrap text-[#dbdee1]">
                          {renderRich(descText)}
                        </div>
                      )}

                      {fieldRows.length > 0 && (
                        <div className="space-y-2">
                          {fieldRows.map((row, ri) => (
                            <div
                              key={ri}
                              className="grid gap-2"
                              style={{ gridTemplateColumns: `repeat(${Math.max(row.length, 1)}, minmax(0, 1fr))` }}
                            >
                              {row.map((f, i) => (
                                <div key={i}>
                                  <div className="text-[11.5px] font-bold text-white">
                                    {substitute(f.name, guildName)}
                                  </div>
                                  <div className="text-[13px] leading-snug whitespace-pre-wrap text-[#dbdee1]">
                                    {renderMd(substitute(f.value, guildName))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {showThumbnail && (
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#1e1f22]">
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
                      <FadeImg src={imageUrl} alt="" className="w-full object-cover" />
                    </div>
                  )}
                  {(footerTextShown || showTimestamp) && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#949ba4]">
                      {footerIconShown && (
                        <GuildIcon src={footIcon} name={guildName} size={16} rounded="full" />
                      )}
                      {footerTextShown && <span>{footerTextShown}</span>}
                      {footerTextShown && showTimestamp && <span className="opacity-60">•</span>}
                      {showTimestamp && <span>{formatPreviewTimestamp()}</span>}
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

export function moderationPreviewFields(kind: string): PreviewField[] {
  switch (kind) {
    case 'warn':
      return [
        { name: 'Usuario', value: `${SAMPLE.user}\n@usuario`, inline: true },
        { name: 'Moderador', value: `${SAMPLE.mod}\n@moderador`, inline: true },
        { name: 'Motivo', value: SAMPLE.reason, inline: true },
        { name: 'Advertencias', value: `\`${SAMPLE.count}\``, inline: true },
      ];
    case 'unwarn':
      return [
        { name: 'Usuario', value: `${SAMPLE.user}\n@usuario`, inline: true },
        { name: 'Moderador', value: SAMPLE.mod, inline: true },
        { name: 'Restantes', value: `\`${SAMPLE.count}\``, inline: true },
        { name: 'Motivo', value: SAMPLE.reason, inline: true },
      ];
    case 'ban':
    case 'kick':
    case 'timeout':
    case 'unban':
      return [
        { name: 'Usuario', value: `${SAMPLE.user}\n@usuario`, inline: true },
        { name: 'Moderador', value: `${SAMPLE.mod}\n@moderador`, inline: true },
        { name: 'Motivo', value: SAMPLE.reason, inline: false },
      ];
    default:
      return [];
  }
}
