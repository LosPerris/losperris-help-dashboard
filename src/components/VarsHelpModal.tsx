'use client';

import { useState, type ReactNode } from 'react';
import { Modal } from '@/components/Modal';
import { Icons } from '@/components/Icons';
import { IconTipButton } from '@/components/EmbedBuilder';
import { PreviewBotAvatar, PreviewBotName } from '@/components/DiscordPreview';
import { useT } from '@/components/I18nProvider';
import { BUILTIN_ICON_URLS, getMessageVar, recommendedVarsFor } from '@/lib/messageVars';

const tokens = (s: string) => (s.match(/\{\{\w+\}\}/g) || []).map((t) => t.slice(2, -2));

function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded-md border border-[var(--lp-accent)]/25 bg-[var(--lp-accent-soft)] px-1.5 py-px font-mono text-[12px] break-all text-[var(--lp-accent-hover)]">
      {children}
    </code>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-sunken)]/60 p-4">
      <h3 className="mb-2.5 flex items-center gap-2 text-[13.5px] font-semibold text-white">
        <span className="shrink-0 text-[var(--lp-accent-hover)]">{icon}</span>
        {title}
      </h3>
      <div className="space-y-2.5 text-[13px] leading-relaxed break-words text-zinc-400">{children}</div>
    </section>
  );
}

function VarChips({ keys }: { keys: string[] }) {
  if (!keys.length) return null;
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
      {keys.map((k) => (
        <li key={k} className="flex min-w-0 flex-col gap-1 rounded-xl bg-white/[0.03] px-2.5 py-2">
          <span className="font-mono text-[12px] font-semibold break-all text-[var(--lp-accent-hover)]">{`{{${k}}}`}</span>
          <span className="text-[11.5px] leading-snug text-zinc-400">{getMessageVar(k)?.label || k}</span>
        </li>
      ))}
    </ul>
  );
}

const V = ({ children }: { children: ReactNode }) => (
  <span className="font-medium text-[var(--lp-accent-hover)]">{children}</span>
);

/** Como un campo del editor (mismo estilo que los textarea del EmbedBuilder). */
function EditorSample() {
  const t = useT();
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-[12px] font-semibold tracking-[0.06em] text-[var(--lp-text)] uppercase">
        {t('vars.help.editorSampleTitle')}
      </div>
      <div className="rounded-xl border border-lp-border bg-lp-sunken px-3 pt-2.5 pb-2 text-sm leading-relaxed break-words text-zinc-300">
        <V>{'{{user}}'}</V> {t('vars.help.editorSampleLine1')}
        <br />
        {t('vars.help.editorSampleReason')} <V>{'{{reason}}'}</V>
        <div className="mt-2 text-right text-xs text-lp-muted">52/4096</div>
      </div>
    </div>
  );
}

/** Como un mensaje de Discord (mismo avatar y nombre que la vista previa). */
function DiscordSample() {
  const t = useT();
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-[12px] font-semibold tracking-[0.06em] text-[var(--lp-text)] uppercase">
        {t('vars.help.discordSampleTitle')}
      </div>
      <div className="flex gap-3 rounded-xl bg-[#313338] p-3">
        <PreviewBotAvatar size={36} />
        <div className="min-w-0">
          <PreviewBotName />
          <div className="mt-1.5 text-[14px] leading-[1.375] break-words text-[#dbdee1]">
            <span className="rounded-[3px] bg-[#5865f2]/30 px-0.5 font-medium text-[#c9cdfb]">@Pepe</span>{' '}
            {t('vars.help.discordSampleLine1')}
            <br />
            {t('vars.help.discordSampleReason')}
          </div>
        </div>
      </div>
    </div>
  );
}

export function VarsHelpModal({
  open,
  onClose,
  messageKey,
  messageLabel,
}: {
  open: boolean;
  onClose: () => void;
  messageKey?: string;
  messageLabel?: string;
}) {
  const t = useT();
  const textKeys = messageKey ? tokens(recommendedVarsFor(messageKey, 'text')) : [];
  const iconKeys = messageKey
    ? tokens(recommendedVarsFor(messageKey, 'icons')).filter((k) => !(k in BUILTIN_ICON_URLS))
    : [];

  const markdownRows: [string, ReactNode][] = [
    ['**negrita**', <b key="b" className="text-zinc-100">{t('vars.help.mdBold')}</b>],
    ['*cursiva*', <i key="i" className="text-zinc-100">{t('vars.help.mdItalic')}</i>],
    ['__subrayado__', <u key="u" className="text-zinc-100">{t('vars.help.mdUnderline')}</u>],
    ['~~tachado~~', <s key="s" className="text-zinc-100">{t('vars.help.mdStrike')}</s>],
    ['`código`', <span key="c" className="text-zinc-100">{t('vars.help.mdCode')}</span>],
    ['||spoiler||', <span key="p" className="text-zinc-100">{t('vars.help.mdSpoiler')}</span>],
    ['> texto', <span key="q" className="text-zinc-100">{t('vars.help.mdQuote')}</span>],
    ['>>> texto', <span key="Q" className="text-zinc-100">{t('vars.help.mdQuoteBlock')}</span>],
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t('vars.help.title')}
      description={t('vars.help.description')}
      footer={
        <button type="button" className="lp-btn-primary lp-btn-sm" onClick={onClose}>
          {t('vars.help.understood')}
        </button>
      }
    >
      <Section icon={<Icons.spark size={14} />} title={t('vars.help.whatIsVarTitle')}>
        <p>{t('vars.help.whatIsVarBody')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <EditorSample />
          <DiscordSample />
        </div>
      </Section>

      <Section icon={<Icons.list size={14} />} title={t('vars.help.textOrImageTitle')}>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-white/[0.03] p-3">
            <div className="mb-1 font-medium text-zinc-100">{t('vars.help.textVarsTitle')}</div>
            <p>
              <Code>{'{{user}}'}</Code> <Code>{'{{guild}}'}</Code>
              {t('vars.help.textVarsRest')}
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.03] p-3">
            <div className="mb-1 font-medium text-zinc-100">{t('vars.help.imageVarsTitle')}</div>
            <p>
              <Code>{'{{icon_user}}'}</Code> <Code>{'{{icon_server}}'}</Code>
              {t('vars.help.imageVarsRest')} <Code>{t('vars.help.imageVarsLinkHint')}</Code>
              {t('vars.help.imageVarsAfterLink')}.
            </p>
          </div>
        </div>
      </Section>

      {(textKeys.length > 0 || iconKeys.length > 0) && (
        <Section
          icon={<Icons.star size={14} />}
          title={`${t('vars.help.forThisMessageTitle')}${messageLabel ? ` · ${messageLabel}` : ''}`}
        >
          <VarChips keys={[...textKeys, ...iconKeys]} />
          <p className="text-[12px] text-zinc-500">{t('vars.help.moreInPicker')}</p>
        </Section>
      )}

      <Section icon={<Icons.image size={14} />} title={t('vars.help.botImagesTitle')}>
        <p>{t('vars.help.botImagesBody')}</p>
        <VarChips keys={Object.keys(BUILTIN_ICON_URLS)} />
        <p className="text-[12px] text-zinc-500">
          {t('vars.help.emptyBannerHint')} <Code>{'{{icon_banner}}'}</Code>.
        </p>
      </Section>

      <Section icon={<Icons.pencil size={14} />} title={t('vars.help.customOrDefaultTitle')}>
        <p>{t('vars.help.customOrDefaultBody')}</p>
        <ul className="space-y-1.5">
          <li className="flex items-start gap-2.5">
            <Icons.pencil size={14} className="mt-[3px] shrink-0 text-zinc-200" />
            <span>
              <b className="font-medium text-zinc-200">{t('vars.help.pencilTip')}</b> {t('vars.help.pencilBody')}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Icons.reset size={14} className="mt-[3px] shrink-0 text-zinc-200" />
            <span>
              <b className="font-medium text-zinc-200">{t('vars.help.resetTip')}</b> {t('vars.help.resetBody')}
            </span>
          </li>
        </ul>
        <p className="text-[12px] text-zinc-500">{t('vars.help.counterHint')}</p>
      </Section>

      <Section icon={<Icons.chat size={14} />} title={t('vars.help.markdownTitle')}>
        <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
          {markdownRows.map(([src, out]) => (
            <li key={String(src)} className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Code>{src}</Code>
              <span className="text-zinc-500">→</span>
              {out}
            </li>
          ))}
        </ul>
      </Section>
    </Modal>
  );
}

/** Icono «?» que abre la ayuda de variables (para la esquina del card). */
export function VarsHelpButton({ messageKey, messageLabel }: { messageKey?: string; messageLabel?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconTipButton label={t('vars.help.buttonTip')} onClick={() => setOpen(true)}>
        <Icons.help size={18} />
      </IconTipButton>
      <VarsHelpModal open={open} onClose={() => setOpen(false)} messageKey={messageKey} messageLabel={messageLabel} />
    </>
  );
}