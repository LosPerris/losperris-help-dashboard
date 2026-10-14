'use client';

import { useState, type ReactNode } from 'react';
import { Modal } from '@/components/Modal';
import { Icons } from '@/components/Icons';
import { IconTipButton } from '@/components/EmbedBuilder';
import { PreviewBotAvatar, PreviewBotName } from '@/components/DiscordPreview';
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
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-[12px] font-semibold tracking-[0.06em] text-[var(--lp-text)] uppercase">
        Lo que escribes · Descripción
      </div>
      <div className="rounded-xl border border-lp-border bg-lp-sunken px-3 pt-2.5 pb-2 text-sm leading-relaxed break-words text-zinc-300">
        <V>{'{{user}}'}</V> recibió una advertencia.
        <br />
        Motivo: <V>{'{{reason}}'}</V>
        <div className="mt-2 text-right text-xs text-lp-muted">52/4096</div>
      </div>
    </div>
  );
}

/** Como un mensaje de Discord (mismo avatar y nombre que la vista previa). */
function DiscordSample() {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-[12px] font-semibold tracking-[0.06em] text-[var(--lp-text)] uppercase">
        Lo que se envía
      </div>
      <div className="flex gap-3 rounded-xl bg-[#313338] p-3">
        <PreviewBotAvatar size={36} />
        <div className="min-w-0">
          <PreviewBotName />
          <div className="mt-1.5 text-[14px] leading-[1.375] break-words text-[#dbdee1]">
            <span className="rounded-[3px] bg-[#5865f2]/30 px-0.5 font-medium text-[#c9cdfb]">@Pepe</span> recibió una
            advertencia.
            <br />
            Motivo: Spam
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
  const textKeys = messageKey ? tokens(recommendedVarsFor(messageKey, 'text')) : [];
  const iconKeys = messageKey
    ? tokens(recommendedVarsFor(messageKey, 'icons')).filter((k) => !(k in BUILTIN_ICON_URLS))
    : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Variables y textos por defecto"
      description="Cómo personalizar el mensaje sin perder lo que el bot pone por defecto."
      footer={
        <button type="button" className="lp-btn-primary lp-btn-sm" onClick={onClose}>
          Entendido
        </button>
      }
    >
      <Section icon={<Icons.spark size={14} />} title="¿Qué es una variable?">
        <p>
          Es un marcador entre llaves dobles que el bot cambia por el dato real al enviar el mensaje. Para insertarlas
          sin escribirlas, usa el botón <Code>{'{}'}</Code> de la barra del campo.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <EditorSample />
          <DiscordSample />
        </div>
      </Section>

      <Section icon={<Icons.list size={14} />} title="Texto o imagen: dónde va cada una">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-white/[0.03] p-3">
            <div className="mb-1 font-medium text-zinc-100">Variables de texto</div>
            <p>
              <Code>{'{{user}}'}</Code> <Code>{'{{guild}}'}</Code>… en título, descripción, autor y footer.
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.03] p-3">
            <div className="mb-1 font-medium text-zinc-100">Variables de imagen</div>
            <p>
              <Code>{'{{icon_user}}'}</Code> <Code>{'{{icon_server}}'}</Code>… solo en imagen, miniatura e iconos. Ahí también
              vale un enlace <Code>https://…</Code>.
            </p>
          </div>
        </div>
      </Section>

      {(textKeys.length > 0 || iconKeys.length > 0) && (
        <Section icon={<Icons.star size={14} />} title={`Para este mensaje${messageLabel ? ` · ${messageLabel}` : ''}`}>
          <VarChips keys={[...textKeys, ...iconKeys]} />
          <p className="text-[12px] text-zinc-500">Hay más en el botón {'{}'} → «Todas».</p>
        </Section>
      )}

      <Section icon={<Icons.image size={14} />} title="Imágenes del bot">
        <p>Funcionan en cualquier mensaje, en los campos de imagen:</p>
        <VarChips keys={Object.keys(BUILTIN_ICON_URLS)} />
        <p className="text-[12px] text-zinc-500">
          Si activas la imagen y la dejas vacía, el bot usa <Code>{'{{icon_banner}}'}</Code>.
        </p>
      </Section>

      <Section icon={<Icons.pencil size={14} />} title="Tu texto o el del bot">
        <p>
          Si escribes tu propio texto, ese tiene prioridad. Si dejas el campo vacío, el bot usa su texto por defecto (el
          que ves en gris).
        </p>
        <ul className="space-y-1.5">
          <li className="flex items-start gap-2.5">
            <Icons.pencil size={14} className="mt-[3px] shrink-0 text-zinc-200" />
            <span>
              <b className="font-medium text-zinc-200">Lápiz:</b> copia el texto por defecto para que lo edites.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Icons.reset size={14} className="mt-[3px] shrink-0 text-zinc-200" />
            <span>
              <b className="font-medium text-zinc-200">Flecha:</b> borra tu texto y vuelve al del bot.
            </span>
          </li>
        </ul>
        <p className="text-[12px] text-zinc-500">Los encuentras junto al contador de caracteres de cada campo.</p>
      </Section>

      <Section icon={<Icons.chat size={14} />} title="Formato (markdown de Discord)">
        <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
          {[
            ['**negrita**', <b key="b" className="text-zinc-100">negrita</b>],
            ['*cursiva*', <i key="i" className="text-zinc-100">cursiva</i>],
            ['__subrayado__', <u key="u" className="text-zinc-100">subrayado</u>],
            ['~~tachado~~', <s key="s" className="text-zinc-100">tachado</s>],
            ['`código`', <span key="c" className="text-zinc-100">código en línea</span>],
            ['||spoiler||', <span key="p" className="text-zinc-100">texto oculto</span>],
            ['> texto', <span key="q" className="text-zinc-100">cita de una línea</span>],
            ['>>> texto', <span key="Q" className="text-zinc-100">cita hasta el final</span>],
          ].map(([src, out]) => (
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
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconTipButton label="Cómo funcionan las variables y los textos por defecto" onClick={() => setOpen(true)}>
        <Icons.help size={18} />
      </IconTipButton>
      <VarsHelpModal open={open} onClose={() => setOpen(false)} messageKey={messageKey} messageLabel={messageLabel} />
    </>
  );
}
