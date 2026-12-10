'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, PageHeader, SaveBar, OptionCard, OptionGrid, inputClass } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

export default function GeneralPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const lang = String(settings.guild_language || 'es');

  return (
    <div className="lp-stagger mx-auto max-w-2xl space-y-6">
      <PageHeader
        kicker={t('general.kicker')}
        title={t('general.title')}
        description={t('general.description')}
      />
      <Card title={t('general.commands')} description={t('general.commandsDesc')}>
        <Field label={t('general.prefix')} subtitle={t('general.prefixHint')}>
          <input
            className={inputClass}
            maxLength={5}
            value={String(settings.command_prefix ?? '')}
            placeholder="%"
            onChange={(e) => set('command_prefix', e.target.value.trim())}
          />
        </Field>
      </Card>
      <Card title={t('general.language')} description={t('general.languageDesc')}>
        <Field label={t('general.botLanguage')} subtitle={t('general.botLanguageHint')}>
          <OptionGrid cols={2}>
            <OptionCard
              selected={lang === 'es'}
              onSelect={() => set('guild_language', 'es')}
              label={t('general.spanish')}
              hint={t('general.spanishHint')}
            />
            <OptionCard
              selected={lang === 'en'}
              onSelect={() => set('guild_language', 'en')}
              label={t('general.english')}
              hint={t('general.englishHint')}
            />
          </OptionGrid>
        </Field>
      </Card>
      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(['guild_language', 'command_prefix'])}
        onReset={reset}
      />
    </div>
  );
}
