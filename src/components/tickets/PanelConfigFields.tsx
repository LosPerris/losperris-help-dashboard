'use client';

import type { ComponentProps, Dispatch, SetStateAction } from 'react';
import { ColorPicker, Field, Toggle } from '@/components/ui';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { normalizeHex } from '@/lib/guildConfig';
import { DEFAULT_PANEL_COLOR, type PanelConfig } from '@/lib/tickets';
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
};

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
    </>
  );
}
