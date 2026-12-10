'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Card,
  Field,
  HintLink,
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
import { useT } from '@/components/I18nProvider';

type TemplateField = NonNullable<EmbedTemplate['fields']>[number];

const TEMPLATES_TTL = 2 * 60_000;

function snapshot(list: EmbedTemplate[]) {
  return JSON.stringify(list);
}

export default function TemplatesPage() {
  const { guildId } = useParams() as { guildId: string };
  const t = useT();
  const [templates, setTemplates] = useState<EmbedTemplate[]>([]);
  const [savedSnap, setSavedSnap] = useState('[]');
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const clearMessage = useCallback(() => setMessage(null), []);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  function emptyTemplate(): EmbedTemplate {
    return {
      id: crypto.randomUUID(),
      name: t('templates.defaultName'),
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

  function cloneTemplate(tmpl: EmbedTemplate): EmbedTemplate {
    return {
      ...tmpl,
      id: crypto.randomUUID(),
      name: `${tmpl.name} ${t('templates.copySuffix')}`.slice(0, 100),
      fields: (tmpl.fields || []).map((f) => ({ ...f })),
      updatedAt: new Date().toISOString(),
    };
  }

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
        if (prev && list.some((tmpl) => tmpl.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [guildId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => snapshot(templates) !== savedSnap, [templates, savedSnap]);
  const current = templates.find((tmpl) => tmpl.id === selected) || null;

  function update(patch: Partial<EmbedTemplate>) {
    if (!selected) return;
    setTemplates((list) =>
      list.map((tmpl) => (tmpl.id === selected ? { ...tmpl, ...patch, updatedAt: new Date().toISOString() } : tmpl))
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
        setMessage(d.error || t('templates.saveError'));
        return;
      }
      setClientCache(`/api/guilds/${guildId}/embed-templates`, { templates: d.templates }, TEMPLATES_TTL);
      setTemplates(d.templates);
      setSavedSnap(snapshot(d.templates));
      setMessage(t('templates.saved'));
      if (selected && !d.templates.some((tmpl: EmbedTemplate) => tmpl.id === selected)) {
        setSelected(d.templates[0]?.id || null);
      }
    } catch {
      setMessage(t('templates.networkError'));
    } finally {
      setSaving(false);
    }
  }

  function add() {
    if (templates.length >= MAX_EMBED_TEMPLATES) {
      setMessage(t('templates.maxTemplates', { n: MAX_EMBED_TEMPLATES }));
      return;
    }
    const tmpl = emptyTemplate();
    setTemplates((list) => [...list, tmpl]);
    setSelected(tmpl.id);
    setMessage(null);
  }

  function duplicate() {
    if (!current) return;
    if (templates.length >= MAX_EMBED_TEMPLATES) {
      setMessage(t('templates.maxTemplates', { n: MAX_EMBED_TEMPLATES }));
      return;
    }
    const tmpl = cloneTemplate(current);
    setTemplates((list) => [...list, tmpl]);
    setSelected(tmpl.id);
    setMessage(null);
  }

  function remove() {
    setConfirmRemove(false);
    if (!selected || !current) return;
    const next = templates.filter((tmpl) => tmpl.id !== selected);
    setTemplates(next);
    setSelected(next[0]?.id || null);
    setMessage(null);
  }

  function reset() {
    try {
      const list = JSON.parse(savedSnap) as EmbedTemplate[];
      setTemplates(list);
      setSelected((prev) => (prev && list.some((tmpl) => tmpl.id === prev) ? prev : list[0]?.id || null));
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
    <div className="lp-stagger mx-auto max-w-[1124px] space-y-6">
      <PageHeader
        kicker={t('templates.kicker')}
        title={t('templates.title')}
        description={t('templates.description')}
      />

      <Card
        title={t('templates.listTitle')}
        description={t('templates.listDesc', { n: templates.length, max: MAX_EMBED_TEMPLATES })}
      >
        <SearchableDropdown
          label={t('templates.active')}
          subtitle={t('templates.activeHint')}
          value={selected || ''}
          display={current?.name || t('templates.none')}
          placeholder={t('templates.choose')}
          searchPlaceholder={t('common.search')}
          onChange={(v) => setSelected(v)}
          options={templates.map((tmpl) => ({
            id: tmpl.id,
            primary: tmpl.name,
            secondary: tmpl.title || tmpl.description?.slice(0, 60) || t('templates.noContent'),
            icon: (
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: normalizeHex(tmpl.color || '', '#ff6b00') }}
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
            {t('templates.new')}
          </button>
          <button
            type="button"
            onClick={duplicate}
            disabled={!current}
            className="rounded-xl border border-[var(--lp-border)] px-3 py-2 text-sm text-[var(--lp-muted)] disabled:opacity-40"
          >
            {t('templates.duplicate')}
          </button>
          <button
            type="button"
            onClick={() => setConfirmRemove(true)}
            disabled={!current}
            className="rounded-xl border border-red-500/30 px-3 py-2 text-sm text-red-300 disabled:opacity-40"
          >
            {t('templates.delete')}
          </button>
        </div>
        <HintLink
          href={`/dashboard/${guildId}/custom`}
          description={t('templates.customHint')}
          action={t('templates.customAction')}
        />
      </Card>

      {current ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] lg:items-start">
          <Card title={current.name} description={t('templates.editorDesc')}>
            <Field label={t('templates.internalName')} subtitle={t('templates.internalNameHint')}>
              <input
                className={inputClass}
                value={current.name}
                maxLength={100}
                onChange={(e) => update({ name: e.target.value.slice(0, 100) })}
              />
            </Field>

            <Field label={t('templates.fieldTitle')}>
              <LimitedInput value={current.title || ''} onChange={(v) => update({ title: v })} />
            </Field>

            <Field label={t('templates.fieldDescription')}>
              <LimitedTextarea
                value={current.description || ''}
                onChange={(v) => update({ description: v })}
                max={LIMITS.description}
              />
            </Field>

            <Field label={t('templates.fieldColor')}>
              <ColorPicker value={color} fallback="#ff6b00" onChange={(v) => update({ color: normalizeHex(v, '#ff6b00') })} />
            </Field>

            <Field label={t('templates.fieldFooter')}>
              <LimitedInput value={current.footer || ''} onChange={(v) => update({ footer: v })} max={2048} />
            </Field>

            <Field label={t('templates.thumbnail')} subtitle={t('templates.thumbnailHint')}>
              <input
                className={inputClass}
                value={current.thumbnail || ''}
                placeholder="https://…"
                onChange={(e) => update({ thumbnail: e.target.value })}
              />
            </Field>

            <Field label={t('templates.image')} subtitle={t('templates.imageHint')}>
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
                  <div className="text-sm font-semibold text-white">{t('templates.fields')}</div>
                  <p className="text-xs text-[var(--lp-muted)]">
                    {t('templates.fieldsMeta', { n: fields.length })}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={fields.length >= 25}
                  onClick={() =>
                    update({
                      fields: [
                        ...fields,
                        { name: t('templates.defaultFieldName'), value: t('templates.defaultFieldValue'), inline: true },
                      ],
                    })
                  }
                  className="rounded-lg border border-[var(--lp-border)] px-2.5 py-1.5 text-xs text-[var(--lp-muted)] disabled:opacity-40"
                >
                  {t('templates.addField')}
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
                      {t('templates.removeField')}
                    </button>
                  </div>
                  <input
                    className={inputClass}
                    value={f.name}
                    maxLength={256}
                    placeholder={t('templates.fieldName')}
                    onChange={(e) => updateField(i, { name: e.target.value.slice(0, 256) })}
                  />
                  <textarea
                    className={`${inputClass} min-h-[72px] resize-y`}
                    value={f.value}
                    maxLength={1024}
                    placeholder={t('templates.fieldValue')}
                    onChange={(e) => updateField(i, { value: e.target.value.slice(0, 1024) })}
                  />
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--lp-muted)]">
                    <input
                      type="checkbox"
                      checked={Boolean(f.inline)}
                      onChange={(e) => updateField(i, { inline: e.target.checked })}
                    />
                    {t('templates.fieldInline')}
                  </label>
                </div>
              ))}
            </div>
          </Card>

          <aside className="order-first lg:order-none lg:sticky lg:top-4 lg:self-start">
            <div className="rounded-2xl border border-[var(--lp-border)] bg-lp-sunken p-4">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <div className="text-[12px] font-semibold tracking-[0.06em] text-[var(--lp-text)] uppercase">
                  {t('common.preview')}
                </div>
                <span className="text-[11px] text-[var(--lp-muted)]">{t('common.live')}</span>
              </div>
              <div className="max-h-[min(70vh,640px)] overflow-y-auto overscroll-contain pr-0.5">
                <DiscordMessagePreview
                  title={current.title || ''}
                  description={current.description || ''}
                  color={color}
                  footer={current.footer || undefined}
                  fields={fields.map((f) => ({ name: f.name, value: f.value, inline: f.inline }))}
                  showThumbnail={Boolean(current.thumbnail)}
                  thumbnailUrl={current.thumbnail || null}
                  imageUrl={current.image || null}
                  showFooterText={Boolean((current.footer || '').trim())}
                />
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <p className="text-sm text-[var(--lp-muted)]">{t('templates.empty')}</p>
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
        title={t('templates.confirmDeleteTitle', { name: current?.name || '' })}
        description={t('templates.confirmDeleteDesc')}
        confirmLabel={t('templates.confirmDelete')}
        danger
        onConfirm={remove}
        onClose={() => setConfirmRemove(false)}
      />
    </div>
  );
}
