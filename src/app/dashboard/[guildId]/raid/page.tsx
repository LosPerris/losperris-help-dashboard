'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, NumberInput, PageHeader, SaveBar, Toggle } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

const KEYS = [
  'raid_enabled',
  'raid_join_threshold',
  'raid_window_seconds',
  'raid_lockdown_minutes',
  'raid_action',
  'raid_kick',
] as const;

export default function RaidPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = settings.raid_enabled === true;
  const kick = settings.raid_kick === true;
  const action = String(settings.raid_action || 'lockdown');

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader kicker={t('raidPage.kicker')} title={t('raidPage.title')} description={t('raidPage.description')} />

      <Card title={t('raidPage.status')} description={t('raidPage.statusDesc')}>
        <Toggle
          label={t('raidPage.enable')}
          hint={t('raidPage.enableHint')}
          checked={enabled}
          onChange={(v) => set('raid_enabled', v)}
        />
        <Toggle
          label={t('raidPage.kick')}
          hint={t('raidPage.kickHint')}
          checked={kick}
          onChange={(v) => set('raid_kick', v)}
        />
      </Card>

      <Card title={t('raidPage.thresholds')} description={t('raidPage.thresholdsDesc')}>
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <Field inGrid label={t('raidPage.joinThreshold')} subtitle={t('raidPage.joinThresholdHint')}>
            <NumberInput
              min={3}
              max={50}
              value={Number(settings.raid_join_threshold ?? 10)}
              onChange={(n) => set('raid_join_threshold', n)}
            />
          </Field>
          <Field inGrid label={t('raidPage.window')} subtitle={t('raidPage.windowHint')}>
            <NumberInput
              min={5}
              max={120}
              value={Number(settings.raid_window_seconds ?? 15)}
              onChange={(n) => set('raid_window_seconds', n)}
            />
          </Field>
          <Field inGrid label={t('raidPage.lockdownMinutes')} subtitle={t('raidPage.lockdownMinutesHint')}>
            <NumberInput
              min={1}
              max={1440}
              value={Number(settings.raid_lockdown_minutes ?? 10)}
              onChange={(n) => set('raid_lockdown_minutes', n)}
            />
          </Field>
        </div>
        <Field label={t('raidPage.action')} subtitle={t('raidPage.actionHint')}>
          <select
            className="w-full rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-3 py-2 text-sm text-white"
            value={action}
            onChange={(e) => set('raid_action', e.target.value)}
          >
            <option value="lockdown">{t('raidPage.actionLockdown')}</option>
            <option value="alert">{t('raidPage.actionAlert')}</option>
          </select>
        </Field>
      </Card>

      <Card title={t('raidPage.manual')} description={t('raidPage.manualDesc')}>
        <p className="text-sm text-[var(--lp-muted)]">{t('raidPage.manualBody')}</p>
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