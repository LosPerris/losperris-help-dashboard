'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Card,
  Field,
  inputClass,
  LimitedInput,
  LimitedTextarea,
  PageHeader,
  ColorPicker,
  SaveBar,
  LIMITS,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { cachedFetchJson, setClientCache } from '@/lib/clientCache';
import { ConfirmDialog } from '@/components/Modal';
import { DiscordMessagePreview } from '@/components/DiscordPreview';
import { SearchableDropdown } from '@/components/Dropdown';
import { normalizeHex } from '@/lib/guildConfig';
import { MAX_EMBED_TEMPLATES, type EmbedTemplate } from '@/lib/embedTemplates';

type TemplateField = NonNullable<EmbedTemplate['fields']>[number];

const TEMPLATES_TTL = 2 * 60_000;

function emptyTemplate(): EmbedTemplate {
  return {
    id: crypto.randomUUID(),
    name: 'Nueva plantilla',
    title: '',
    description: '',
    color: '#ff6b00',
    footer: '',
    thumbnail: '',
    image: '',
    fields: [],
    updatedAt: new Date().toISOString(),
  };
}

function cloneTemplate(t: EmbedTemplate): EmbedTemplate {
  return {
    ...t,
    id: crypto.randomUUID(),
    name: `${t.name} (copia)`.slice(0, 100),
    fields: (t.fields || []).map((f) => ({ ...f })),
    updatedAt: new Date().toISOString(),
  };
}

function snapshot(list: EmbedTemplate[]) {
  return JSON.stringify(list);
}

export default function TemplatesPage() {
  const { guildId } = useParams() as { guildId: string };
  const [templates, setTemplates] = useState<EmbedTemplate[]>([]);
  const [savedSnap, setSavedSnap] = useState('[]');
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const clearMessage = useCallback(() => setMessage(null), []);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await cachedFetchJson<{ templates?: EmbedTemplate[] }>(
        `/api/guilds/${guildId}/embed-templates`,
        TEMPLATES_TTL
      );
      const list: EmbedTemplate[] = d.templates || [];
      setTemplates(list);
      setSavedSnap(snapshot(list));
      setSelected((prev) => {
        if (prev && list.some((t) => t.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, [guildId]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => snapshot(templates) !== savedSnap, [templates, savedSnap]);
  const current = templates.find((t) => t.id === selected) || null;

  function update(patch: Partial<EmbedTemplate>) {
    if (!selected) return;
    setTemplates((list) =>
      list.map((t) => (t.id === selected ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t))
    );
    setMessage(null);
  }

  function updateField(index: number, patch: Partial<TemplateField>) {
    if (!current) return;
    const fields = [...(current.fields || [])];
    fields[index] = { ...fields[index], ...patch };
    update({ fields });
  }

  async function persist(next: EmbedTemplate[]) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/guilds/${guildId}/embed-templates`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templates: next }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMessage(d.error || 'Error al guardar');
        return;
      }
      setClientCache(`/api/guilds/${guildId}/embed-templates`, { templates: d.templates }, TEMPLATES_TTL);
      setTemplates(d.templates);
      setSavedSnap(snapshot(d.templates));
      setMessage('Guardado');
      if (selected && !d.templates.some((t: EmbedTemplate) => t.id === selected)) {
        setSelected(d.templates[0]?.id || null);
      }
    } catch {
      setMessage('Error de red');
    } finally {
      setSaving(false);
    }
  }

  function add() {
    if (templates.length >= MAX_EMBED_TEMPLATES) {
      setMessage(`Máximo ${MAX_EMBED_TEMPLATES} plantillas`);
      return;
    }
    const t = emptyTemplate();
    setTemplates((list) => [...list, t]);
    setSelected(t.id);
    setMessage(null);
  }

  function duplicate() {
    if (!current) return;
    if (templates.length >= MAX_EMBED_TEMPLATES) {
      setMessage(`Máximo ${MAX_EMBED_TEMPLATES} plantillas`);
      return;
    }
    const t = cloneTemplate(current);
    setTemplates((list) => [...list, t]);
    setSelected(t.id);
    setMessage(null);
  }

  function remove() {
    setConfirmRemove(false);
    if (!selected || !current) return;
    const next = templates.filter((t) => t.id !== selected);
    setTemplates(next);
    setSelected(next[0]?.id || null);
    setMessage(null);
  }

  function reset() {
    try {
      const list = JSON.parse(savedSnap) as EmbedTemplate[];
      setTemplates(list);
      setSelected((prev) => (prev && list.some((t) => t.id === prev) ? prev : list[0]?.id || null));
      setMessage(null);
    } catch {
      load();
    }
  }

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const color = normalizeHex(current?.color || '', '#ff6b00');
  const fields = current?.fields || [];

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Plantillas"
        description="Biblioteca de embeds reutilizables (anuncios, reglas, etc.). No es lo mismo que Personalización de warn/ban."
      />

      <p className="text-sm text-[var(--lp-text)]">
        Textos de moderación →{' '}
        <Link
          href={`/dashboard/${guildId}/custom`}
          prefetch={false}
          className="lp-link"
        >
          Personalización
        </Link>
        . En Discord: <span className="text-[var(--lp-muted)]">/embed builder</span> para cargar o enviar.
      </p>

      <Card title="Plantillas" description={`${templates.length}/${MAX_EMBED_TEMPLATES} · Edita y guarda con la barra inferior.`}>
        <SearchableDropdown
          label="Plantilla activa"
          subtitle="¿Qué plantilla quieres editar?"
          value={selected || ''}
          display={current?.name || 'Ninguna'}
          placeholder="Elige plantilla"
          searchPlaceholder="Buscar…"
          onChange={(v) => setSelected(v)}
          options={templates.map((t) => ({
            id: t.id,
            primary: t.name,
            secondary: t.title || t.description?.slice(0, 60) || 'Sin contenido',
            icon: (
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: normalizeHex(t.color || '', '#ff6b00') }}
              />
            ),
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={add}
            className="rounded-xl border border-dashed border-[var(--lp-border-strong)] px-3 py-2 text-sm text-[var(--lp-muted)] hover:border-[var(--lp-border-strong)]"
          >
            + Nueva
          </button>
          <button
            type="button"
            onClick={duplicate}
            disabled={!current}
            className="rounded-xl border border-[var(--lp-border)] px-3 py-2 text-sm text-[var(--lp-muted)] disabled:opacity-40"
          >
            Duplicar
          </button>
          <button
            type="button"
            onClick={() => setConfirmRemove(true)}
            disabled={!current}
            className="rounded-xl border border-red-500/30 px-3 py-2 text-sm text-red-300 disabled:opacity-40"
          >
            Eliminar
          </button>
        </div>
      </Card>

      {current && (
        <Card title={current.name} description="Campos del embed de Discord.">
          <Field label="Nombre interno" subtitle="¿Cómo quieres identificarla en la lista y en /embed builder?">
            <input
              className={inputClass}
              value={current.name}
              maxLength={100}
              onChange={(e) => update({ name: e.target.value.slice(0, 100) })}
            />
          </Field>

          <Field label="Título">
            <LimitedInput value={current.title || ''} onChange={(v) => update({ title: v })} />
          </Field>

          <Field label="Descripción">
            <LimitedTextarea
              value={current.description || ''}
              onChange={(v) => update({ description: v })}
              max={LIMITS.description}
            />
          </Field>

          <Field label="Color">
            <ColorPicker value={color} fallback="#ff6b00" onChange={(v) => update({ color: normalizeHex(v, '#ff6b00') })} />
          </Field>

          <Field label="Footer">
            <LimitedInput value={current.footer || ''} onChange={(v) => update({ footer: v })} max={2048} />
          </Field>

          <Field label="Thumbnail (URL)" subtitle="¿Quieres una imagen pequeña a la derecha? Vacío = ninguna.">
            <input
              className={inputClass}
              value={current.thumbnail || ''}
              placeholder="https://…"
              onChange={(e) => update({ thumbnail: e.target.value })}
            />
          </Field>

          <Field label="Imagen (URL)" subtitle="¿Quieres una imagen grande debajo del contenido?">
            <input
              className={inputClass}
              value={current.image || ''}
              placeholder="https://…"
              onChange={(e) => update({ image: e.target.value })}
            />
          </Field>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Fields</div>
                <p className="text-xs text-[var(--lp-muted)]">{fields.length}/25 · name / value / inline</p>
              </div>
              <button
                type="button"
                disabled={fields.length >= 25}
                onClick={() =>
                  update({
                    fields: [...fields, { name: 'Campo', value: 'Valor', inline: true }],
                  })
                }
                className="rounded-lg border border-[var(--lp-border)] px-2.5 py-1.5 text-xs text-[var(--lp-muted)] disabled:opacity-40"
              >
                + Field
              </button>
            </div>
            {fields.map((f, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-[var(--lp-border)] bg-lp-surface p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--lp-muted)]">#{i + 1}</span>
                  <button
                    type="button"
                    onClick={() => update({ fields: fields.filter((_, j) => j !== i) })}
                    className="text-[11px] text-red-300/80 hover:text-red-300"
                  >
                    Quitar
                  </button>
                </div>
                <input
                  className={inputClass}
                  value={f.name}
                  maxLength={256}
                  placeholder="Nombre"
                  onChange={(e) => updateField(i, { name: e.target.value.slice(0, 256) })}
                />
                <textarea
                  className={`${inputClass} min-h-[72px] resize-y`}
                  value={f.value}
                  maxLength={1024}
                  placeholder="Valor"
                  onChange={(e) => updateField(i, { value: e.target.value.slice(0, 1024) })}
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--lp-muted)]">
                  <input
                    type="checkbox"
                    checked={Boolean(f.inline)}
                    onChange={(e) => updateField(i, { inline: e.target.checked })}
                  />
                  Inline
                </label>
              </div>
            ))}
          </div>

          <div>
            <div className="mb-2 text-sm font-semibold text-white">Vista previa</div>
            <DiscordMessagePreview
              title={current.title || 'Título'}
              description={current.description || 'Descripción'}
              color={color}
              footer={current.footer || undefined}
              fields={fields.map((f) => ({ name: f.name, value: f.value, inline: f.inline }))}
              showThumbnail={Boolean(current.thumbnail)}
              thumbnailUrl={current.thumbnail || null}
              imageUrl={current.image || null}
            />
          </div>
        </Card>
      )}

      {!current && (
        <p className="text-sm text-[var(--lp-muted)]">Crea una plantilla con «+ Nueva» para empezar.</p>
      )}

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => persist(templates)}
        onReset={reset}
      />

      <ConfirmDialog
        open={confirmRemove && Boolean(current)}
        title={`¿Eliminar «${current?.name || ''}»?`}
        description="Se quita de la lista; no se borra hasta que guardes."
        confirmLabel="Eliminar"
        danger
        onConfirm={remove}
        onClose={() => setConfirmRemove(false)}
      />
    </div>
  );
}
