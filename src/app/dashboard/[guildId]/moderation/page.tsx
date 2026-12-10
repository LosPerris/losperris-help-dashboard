'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { useT } from '@/components/I18nProvider';

const ACTIONS: { title: string; publicKey: string; dmKey?: string }[] = [
  { title: 'Ban', publicKey: 'ban_public', dmKey: 'ban_dm' },
  { title: 'Kick', publicKey: 'kick_public', dmKey: 'kick_dm' },
  { title: 'Timeout', publicKey: 'timeout_public', dmKey: 'timeout_dm' },
  { title: 'Unban', publicKey: 'unban_public' },
];

const KEYS = ['mod_public_channel', ...ACTIONS.flatMap((a) => (a.dmKey ? [a.publicKey, a.dmKey] : [a.publicKey]))];

export default function ModerationPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('moderation.kicker')}
        title={t('moderation.title')}
        description={t('moderation.description')}
      />

      <Card title={t('moderation.channel')} description={t('moderation.channelDesc')}>
        <ChannelSelect
          label={t('moderation.channelLabel')}
          subtitle={t('moderation.channelHint')}
          value={String(settings.mod_public_channel || '')}
          onChange={(v) => set('mod_public_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title={t('moderation.actions')} description={t('moderation.actionsDesc')}>
        <Field label={t('moderation.announcements')} subtitle={t('moderation.announcementsHint')}>
          <ToggleGrid>
            {ACTIONS.flatMap((action) => {
              const items = [
                <Toggle
                  key={action.publicKey}
                  label={t('moderation.inChannel', { action: action.title })}
                  hint={t('moderation.inChannelHint')}
                  checked={Boolean(settings[action.publicKey])}
                  onChange={(v) => set(action.publicKey, v)}
                />,
              ];
              if (action.dmKey) {
                items.push(
                  <Toggle
                    key={action.dmKey}
                    label={t('moderation.dmOf', { action: action.title.toLowerCase() })}
                    hint={t('moderation.dmHint')}
                    checked={Boolean(settings[action.dmKey])}
                    onChange={(v) => set(action.dmKey!, v)}
                  />
                );
              }
              return items;
            })}
          </ToggleGrid>
        </Field>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(KEYS)}
        onReset={reset}
      />
    </div>
  );
}
