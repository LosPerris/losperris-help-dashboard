'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Toggle, SaveBar, Field, NumberInput, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

const KEYS = [
  'antispam_enabled',
  'antispam_msg_limit',
  'antispam_window_ms',
  'antispam_warn_threshold',
  'antispam_mute_duration_ms',
] as const;

export default function AntispamPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = Boolean(settings.antispam_enabled);
  const windowSec = Math.round(Number(settings.antispam_window_ms ?? 3000) / 1000);
  const muteMin = Math.round(Number(settings.antispam_mute_duration_ms ?? 300000) / 60000);

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('antispam.kicker')}
        title={t('antispam.title')}
        description={t('antispam.description')}
      />

      <Card title={t('antispam.status')} description={t('antispam.statusDesc')}>
        <Toggle
          label={t('antispam.enable')}
          hint={t('antispam.enableHint')}
          checked={enabled}
          onChange={(v) => set('antispam_enabled', v)}
        />
      </Card>

      <Card title={t('antispam.limits')} description={t('antispam.limitsDesc')}>
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <Field inGrid label={t('antispam.msgLimit')} subtitle={t('antispam.msgLimitHint')}>
            <NumberInput
              min={3}
              max={20}
              value={Number(settings.antispam_msg_limit ?? 5)}
              onChange={(n) => set('antispam_msg_limit', n)}
            />
          </Field>
          <Field inGrid label={t('antispam.window')} subtitle={t('antispam.windowHint')}>
            <NumberInput
              min={1}
              max={15}
              value={windowSec}
              onChange={(n) => set('antispam_window_ms', n * 1000)}
            />
          </Field>
          <Field inGrid label={t('antispam.warnThreshold')} subtitle={t('antispam.warnThresholdHint')}>
            <NumberInput
              min={1}
              max={10}
              value={Number(settings.antispam_warn_threshold ?? 3)}
              onChange={(n) => set('antispam_warn_threshold', n)}
            />
          </Field>
          <Field inGrid label={t('antispam.muteDuration')} subtitle={t('antispam.muteDurationHint')}>
            <NumberInput
              min={1}
              max={60}
              value={muteMin}
              onChange={(n) => set('antispam_mute_duration_ms', n * 60000)}
            />
          </Field>
        </div>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save([...KEYS])}
        onReset={reset}
      />
    </div>
  );
}
