'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import {
  Card,
  HintLink,
  Toggle,
  ToggleGrid,
  SaveBar,
  Field,
  NumberInput,
  PageHeader,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { useT } from '@/components/I18nProvider';

const KEYS = [
  'warn_public',
  'warn_dm',
  'unwarn_public',
  'unwarn_dm',
  'warn_auto_ban',
  'warn_auto_ban_threshold',
  'warn_channel',
];

export default function WarnPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const autoBan = Boolean(settings.warn_auto_ban);
  const embedsHref = `/dashboard/${guildId}/custom`;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('warn.kicker')}
        title={t('warn.title')}
        description={t('warn.description')}
      />

      <Card title={t('warn.channel')} description={t('warn.channelDesc')}>
        <ChannelSelect
          label={t('warn.channelLabel')}
          subtitle={t('warn.channelHint')}
          value={String(settings.warn_channel || '')}
          onChange={(v) => set('warn_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title={t('warn.notices')} description={t('warn.noticesDesc')}>
        <Field label={t('warn.noticesActive')} subtitle={t('warn.noticesActiveHint')}>
          <ToggleGrid>
            <Toggle
              label={t('warn.announceWarn')}
              hint={t('warn.announceWarnHint')}
              checked={Boolean(settings.warn_public)}
              onChange={(v) => set('warn_public', v)}
            />
            <Toggle
              label={t('warn.dmWarn')}
              hint={t('warn.dmWarnHint')}
              checked={Boolean(settings.warn_dm)}
              onChange={(v) => set('warn_dm', v)}
            />
            <Toggle
              label={t('warn.announceUnwarn')}
              hint={t('warn.announceUnwarnHint')}
              checked={Boolean(settings.unwarn_public)}
              onChange={(v) => set('unwarn_public', v)}
            />
            <Toggle
              label={t('warn.dmUnwarn')}
              hint={t('warn.dmUnwarnHint')}
              checked={Boolean(settings.unwarn_dm)}
              onChange={(v) => set('unwarn_dm', v)}
            />
          </ToggleGrid>
        </Field>
        <HintLink href={embedsHref} description={t('warn.embedsHint')} action={t('warn.embedsAction')} />
      </Card>

      <Card title={t('warn.autoBan')} description={t('warn.autoBanDesc')}>
        <Toggle
          label={t('warn.autoBanToggle')}
          hint={t('warn.autoBanHint')}
          checked={autoBan}
          onChange={(v) => set('warn_auto_ban', v)}
        />
        {autoBan && (
          <Field label={t('warn.threshold')} subtitle={t('warn.thresholdHint')}>
            <NumberInput
              min={1}
              max={50}
              value={Number(settings.warn_auto_ban_threshold ?? 3)}
              onChange={(n) => set('warn_auto_ban_threshold', n)}
            />
          </Field>
        )}
        <HintLink
          href={embedsHref}
          description={t('warn.autoBanEmbedsHint')}
          action={t('warn.embedsAction')}
        />
      </Card>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
