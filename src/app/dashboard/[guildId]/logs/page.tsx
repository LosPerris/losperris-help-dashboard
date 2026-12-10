'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { LOG_TOGGLES } from '@/lib/guildConfig';
import { useT } from '@/components/I18nProvider';

const LABEL_KEYS: Record<string, { label: string; hint: string }> = {
  logs_role_add: { label: 'logs.roleAdd', hint: 'logs.roleAddHint' },
  logs_role_remove: { label: 'logs.roleRemove', hint: 'logs.roleRemoveHint' },
  logs_message_delete: { label: 'logs.messageDelete', hint: 'logs.messageDeleteHint' },
  logs_message_edit: { label: 'logs.messageEdit', hint: 'logs.messageEditHint' },
  logs_voice_join: { label: 'logs.voiceJoin', hint: 'logs.voiceJoinHint' },
  logs_voice_leave: { label: 'logs.voiceLeave', hint: 'logs.voiceLeaveHint' },
};

export default function LogsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('logs.kicker')}
        title={t('logs.title')}
        description={t('logs.description')}
      />

      <Card title={t('logs.channels')} description={t('logs.channelsDesc')}>
        <ChannelSelect
          label={t('logs.eventsChannel')}
          subtitle={t('logs.eventsChannelHint')}
          hint={t('logs.eventsChannelNote')}
          value={String(settings.logs_channel || '')}
          onChange={(v) => set('logs_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <ChannelSelect
          label={t('logs.sanctionsChannel')}
          subtitle={t('logs.sanctionsChannelHint')}
          hint={t('logs.sanctionsChannelNote')}
          value={String(settings.modlogs_channel || '')}
          onChange={(v) => set('modlogs_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title={t('logs.events')} description={t('logs.eventsDesc')}>
        <Field label={t('logs.eventsActive')} subtitle={t('logs.eventsActiveHint')}>
          <ToggleGrid>
            {LOG_TOGGLES.map((key) => {
              const meta = LABEL_KEYS[key];
              return (
                <Toggle
                  key={key}
                  label={meta ? t(meta.label) : key}
                  hint={meta ? t(meta.hint) : ''}
                  checked={settings[key] !== false}
                  onChange={(v) => set(key, v)}
                />
              );
            })}
          </ToggleGrid>
        </Field>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(['logs_channel', 'modlogs_channel', ...LOG_TOGGLES])}
        onReset={reset}
      />
    </div>
  );
}
