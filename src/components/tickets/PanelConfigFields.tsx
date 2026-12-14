'use client';

import type { ComponentProps, Dispatch, SetStateAction } from 'react';
import { ColorPicker, Field, NumberInput, Segmented, Toggle, inputClass } from '@/components/ui';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { normalizeHex } from '@/lib/guildConfig';
import {
  DEFAULT_PANEL_COLOR,
  type PanelConfig,
  type PanelQuestion,
} from '@/lib/tickets';
import { useT } from '@/components/I18nProvider';

export const EMPTY_PANEL_DRAFT: PanelConfig = {
  rol_staff1: '',
  rol_staff2: null,
  canal_logs: null,
  color_embed: DEFAULT_PANEL_COLOR,
  pedir_valoracion: false,
  transcript_enabled: true,
  transcript_to_logs: true,
  transcript_dm_owner: true,
  idle_enabled: false,
  idle_warn_hours: 24,
  idle_close_hours: 48,
};

function newQuestionId() {
  return `q_${Math.random().toString(36).slice(2, 10)}`;
}

/** Staff, logs, color y valoración: lo mismo en el editor y en el modal. */
export function PanelConfigFields({
  value,
  onChange,
  roles,
  channels,
}: {
  value: PanelConfig;
  onChange: Dispatch<SetStateAction<PanelConfig>>;
  roles: ComponentProps<typeof RoleSelect>['roles'];
  channels: ComponentProps<typeof ChannelSelect>['channels'];
}) {
  const t = useT();

  return (
    <>
      <RoleSelect
        label={t('panel.staff1')}
        subtitle={t('panel.staff1Hint')}
        value={value.rol_staff1 || ''}
        onChange={(v) => onChange((d) => ({ ...d, rol_staff1: v }))}
        roles={roles}
      />
      <RoleSelect
        label={t('panel.staff2')}
        subtitle={t('panel.staff2Hint')}
        value={value.rol_staff2 || ''}
        onChange={(v) => onChange((d) => ({ ...d, rol_staff2: v || null }))}
        roles={roles}
        allowEmpty
      />
      <ChannelSelect
        label={t('panel.logs')}
        subtitle={t('panel.logsHint')}
        value={value.canal_logs || ''}
        onChange={(v) => onChange((d) => ({ ...d, canal_logs: v || null }))}
        channels={channels}
        types={[0, 5]}
      />
      <Field label={t('panel.color')} subtitle={t('panel.colorHint')}>
        <ColorPicker
          value={normalizeHex(value.color_embed, DEFAULT_PANEL_COLOR)}
          fallback={DEFAULT_PANEL_COLOR}
          onChange={(v) => onChange((d) => ({ ...d, color_embed: normalizeHex(v, DEFAULT_PANEL_COLOR) }))}
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Toggle
          label={t('panel.rating')}
          hint={t('panel.ratingHint')}
          checked={Boolean(value.pedir_valoracion)}
          onChange={(v) => onChange((d) => ({ ...d, pedir_valoracion: v }))}
        />
        <Toggle
          label={t('panel.transcript')}
          hint={t('panel.transcriptHint')}
          checked={value.transcript_enabled !== false}
          onChange={(v) => onChange((d) => ({ ...d, transcript_enabled: v }))}
        />
        <Toggle
          label={t('panel.transcriptLogs')}
          hint={t('panel.transcriptLogsHint')}
          checked={value.transcript_to_logs !== false}
          onChange={(v) => onChange((d) => ({ ...d, transcript_to_logs: v }))}
          disabled={value.transcript_enabled === false}
        />
        <Toggle
          label={t('panel.transcriptDm')}
          hint={t('panel.transcriptDmHint')}
          checked={value.transcript_dm_owner !== false}
          onChange={(v) => onChange((d) => ({ ...d, transcript_dm_owner: v }))}
          disabled={value.transcript_enabled === false}
        />
      </div>

      <div className="space-y-3 border-t border-[var(--lp-border)] pt-4">
        <div>
          <p className="text-sm font-medium text-white">{t('panel.idleSection')}</p>
          <p className="mt-0.5 text-[13px] text-[var(--lp-muted)]">{t('panel.idleSectionHint')}</p>
        </div>
        <Toggle
          label={t('panel.idleEnabled')}
          hint={t('panel.idleEnabledHint')}
          checked={Boolean(value.idle_enabled)}
          onChange={(v) => onChange((d) => ({ ...d, idle_enabled: v }))}
        />
        <div
          className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${value.idle_enabled ? '' : 'pointer-events-none opacity-50'}`}
        >
          <Field
            inGrid
            label={t('panel.idleWarn')}
            subtitle={t('panel.idleWarnHint')}
          >
            <NumberInput
              min={1}
              max={168}
              value={value.idle_warn_hours ?? 24}
              onChange={(n) =>
                onChange((d) => {
                  const warn = n;
                  const close = d.idle_close_hours ?? 48;
                  return {
                    ...d,
                    idle_warn_hours: warn,
                    idle_close_hours: close < warn ? warn : close,
                  };
                })
              }
            />
          </Field>
          <Field
            inGrid
            label={t('panel.idleClose')}
            subtitle={t('panel.idleCloseHint')}
          >
            <NumberInput
              min={value.idle_warn_hours ?? 24}
              max={168}
              value={value.idle_close_hours ?? 48}
              onChange={(n) =>
                onChange((d) => {
                  const warn = d.idle_warn_hours ?? 24;
                  return { ...d, idle_close_hours: Math.max(warn, n) };
                })
              }
            />
          </Field>
        </div>
      </div>

      <div className="space-y-3 border-t border-[var(--lp-border)] pt-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-white">{t('panel.questionsSection')}</p>
            <p className="mt-0.5 text-[13px] text-[var(--lp-muted)]">{t('panel.questionsSectionHint')}</p>
          </div>
          {(value.questions?.length ?? 0) < 5 && (
            <button
              type="button"
              className="lp-btn-ghost lp-btn-sm"
              onClick={() =>
                onChange((d) => {
                  const list = [...(d.questions || [])];
                  if (list.length >= 5) return d;
                  const q: PanelQuestion = { id: newQuestionId(), label: '', style: 'short', required: false };
                  return { ...d, questions: [...list, q] };
                })
              }
            >
              {t('panel.questionAdd')}
            </button>
          )}
        </div>
        {(value.questions || []).length === 0 ? (
          <p className="text-[13px] text-[var(--lp-muted-soft)]">{t('panel.questionsEmpty')}</p>
        ) : (
          <ul className="space-y-3">
            {(value.questions || []).map((q, index) => (
              <li
                key={q.id}
                className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] p-3 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wide text-[var(--lp-muted-soft)] uppercase">
                    {t('panel.questionNumber', { n: index + 1 })}
                  </span>
                  <button
                    type="button"
                    className="text-[12px] font-medium text-red-300 hover:text-red-200"
                    onClick={() =>
                      onChange((d) => ({
                        ...d,
                        questions: (d.questions || []).filter((x) => x.id !== q.id),
                      }))
                    }
                  >
                    {t('panel.questionRemove')}
                  </button>
                </div>
                <Field label={t('panel.questionLabel')} subtitle={t('panel.questionLabelHint')}>
                  <input
                    className={inputClass}
                    value={q.label}
                    maxLength={200}
                    onChange={(e) =>
                      onChange((d) => ({
                        ...d,
                        questions: (d.questions || []).map((x) =>
                          x.id === q.id ? { ...x, label: e.target.value } : x
                        ),
                      }))
                    }
                  />
                </Field>
                <Field label={t('panel.questionStyle')} subtitle={t('panel.questionStyleHint')}>
                  <Segmented
                    ariaLabel={t('panel.questionStyle')}
                    value={q.style}
                    onChange={(style) =>
                      onChange((d) => ({
                        ...d,
                        questions: (d.questions || []).map((x) =>
                          x.id === q.id ? { ...x, style } : x
                        ),
                      }))
                    }
                    options={[
                      { id: 'short', label: t('panel.questionStyleShort') },
                      { id: 'paragraph', label: t('panel.questionStyleParagraph') },
                    ]}
                  />
                </Field>
                <Toggle
                  label={t('panel.questionRequired')}
                  hint={t('panel.questionRequiredHint')}
                  checked={Boolean(q.required)}
                  onChange={(required) =>
                    onChange((d) => ({
                      ...d,
                      questions: (d.questions || []).map((x) =>
                        x.id === q.id ? { ...x, required } : x
                      ),
                    }))
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
