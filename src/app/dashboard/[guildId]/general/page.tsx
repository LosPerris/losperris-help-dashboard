'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, PageHeader, SaveBar, OptionCard, OptionGrid, inputClass } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';

export default function GeneralPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const lang = String(settings.guild_language || 'es');

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Ajustes"
        description="Idioma, prefijo de comandos y opciones globales del servidor."
      />
      <Card title="Comandos" description="Prefijo de los comandos de texto. Los slash no lo usan.">
        <Field label="Prefijo" subtitle="De 1 a 5 caracteres, sin espacios. Vacío vuelve al predeterminado.">
          <input
            className={inputClass}
            maxLength={5}
            value={String(settings.command_prefix ?? '')}
            placeholder="%"
            onChange={(e) => set('command_prefix', e.target.value.trim())}
          />
        </Field>
      </Card>
      <Card title="Idioma" description="Afecta los textos por defecto de embeds y comandos.">
        <Field label="Idioma del bot" subtitle="Español o English para los mensajes i18n.">
          <OptionGrid cols={2}>
            <OptionCard
              selected={lang === 'es'}
              onSelect={() => set('guild_language', 'es')}
              label="Español"
              hint="Textos por defecto en español"
            />
            <OptionCard
              selected={lang === 'en'}
              onSelect={() => set('guild_language', 'en')}
              label="English"
              hint="Default texts in English"
            />
          </OptionGrid>
        </Field>
      </Card>
      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(['guild_language', 'command_prefix'])} onReset={reset} />
    </div>
  );
}
