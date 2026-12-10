'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  SaveBar,
  inputClass,
  OptionCard,
  OptionGrid,
  PageHeader,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { useT } from '@/components/I18nProvider';

const KEYS = [
  'verification_channel',
  'verification_role',
  'verification_remove_role',
  'verification_provider',
  'verification_message_id',
];

export default function VerificationPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('verification.kicker')}
        title={t('verification.title')}
        description={t('verification.description')}
      />

      <Card title={t('verification.panel')} description={t('verification.panelDesc')}>
        <ChannelSelect
          label={t('verification.channel')}
          subtitle={t('verification.channelHint')}
          value={String(settings.verification_channel || '')}
          onChange={(v) => set('verification_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <RoleSelect
          label={t('verification.roleGive')}
          subtitle={t('verification.roleGiveHint')}
          value={String(settings.verification_role || '')}
          onChange={(v) => set('verification_role', v || null)}
          roles={roles}
        />
        <RoleSelect
          label={t('verification.roleRemove')}
          subtitle={t('verification.roleRemoveHint')}
          value={String(settings.verification_remove_role || '')}
          onChange={(v) => set('verification_remove_role', v || null)}
          roles={roles}
        />
      </Card>

      <Card title={t('verification.captcha')} description={t('verification.captchaDesc')}>
        <Field label={t('verification.provider')} subtitle={t('verification.providerHint')}>
          <OptionGrid cols={2}>
            <OptionCard
              selected={String(settings.verification_provider || 'cloudflare') === 'cloudflare'}
              onSelect={() => set('verification_provider', 'cloudflare')}
              label="Cloudflare"
              hint={t('verification.cloudflareHint')}
            />
            <OptionCard
              selected={String(settings.verification_provider || 'cloudflare') === 'google'}
              onSelect={() => set('verification_provider', 'google')}
              label="Google"
              hint={t('verification.googleHint')}
            />
          </OptionGrid>
        </Field>
      </Card>

      <Card title={t('verification.existing')} description={t('verification.existingDesc')}>
        <Field label={t('verification.messageId')} subtitle={t('verification.messageIdHint')}>
          <input
            className={inputClass}
            value={String(settings.verification_message_id || '')}
            onChange={(e) => set('verification_message_id', e.target.value.replace(/\D/g, '').slice(0, 20) || null)}
            placeholder={t('verification.messageIdPlaceholder')}
            inputMode="numeric"
          />
        </Field>
      </Card>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
