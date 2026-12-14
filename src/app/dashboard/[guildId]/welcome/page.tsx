'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, MessageFormatTabs, PageHeader, SaveBar, Toggle, inputClass } from '@/components/ui';
import { EmbedForm, PlainMessageEditor } from '@/components/EmbedBuilder';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { VarsHelpButton } from '@/components/VarsHelpModal';
import { useT } from '@/components/I18nProvider';
import { EMBED_COLOR_DEFAULTS, normalizeHex } from '@/lib/guildConfig';
import { defaultMessageText } from '@/lib/messageDefaults';
import { textVarsFor } from '@/lib/messageVars';

const KEYS = [
  'welcome_enabled',
  'welcome_channel',
  'welcome_dm',
  'welcome_as_embed',
  'welcome_title',
  'welcome_desc',
  'welcome_color',
  'goodbye_enabled',
  'goodbye_channel',
  'goodbye_as_embed',
  'goodbye_title',
  'goodbye_desc',
  'goodbye_color',
] as const;

type MessageKind = 'welcome' | 'goodbye';

function MessageSection({
  kind,
  enabled,
  onEnabled,
  channelValue,
  onChannel,
  channels,
  showDm,
  dmEnabled,
  onDm,
  asEmbed,
  onAsEmbed,
  settings,
  set,
  language,
  titleKey,
  descKey,
  colorKey,
  cardTitle,
  cardDesc,
  enableLabel,
  enableHint,
  channelLabel,
  channelHint,
  dmLabel,
  dmHint,
  messageLabel,
}: {
  kind: MessageKind;
  enabled: boolean;
  onEnabled: (v: boolean) => void;
  channelValue: string;
  onChannel: (v: string | null) => void;
  channels: ReturnType<typeof useChannels>;
  showDm?: boolean;
  dmEnabled?: boolean;
  onDm?: (v: boolean) => void;
  asEmbed: boolean;
  onAsEmbed: (v: boolean) => void;
  settings: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
  language: unknown;
  titleKey: string;
  descKey: string;
  colorKey: string;
  cardTitle: string;
  cardDesc: string;
  enableLabel: string;
  enableHint: string;
  channelLabel: string;
  channelHint: string;
  dmLabel?: string;
  dmHint?: string;
  messageLabel: string;
}) {
  const t = useT();
  const defaults = defaultMessageText(kind, language);
  const title = String(settings[titleKey] ?? '');
  const desc = String(settings[descKey] ?? '');
  const color = normalizeHex(String(settings[colorKey] || ''), EMBED_COLOR_DEFAULTS[colorKey]);
  const vars = textVarsFor(kind);

  return (
    <Card
      title={cardTitle}
      description={cardDesc}
      actions={<VarsHelpButton messageKey={kind} messageLabel={messageLabel} />}
    >
      <Toggle label={enableLabel} hint={enableHint} checked={enabled} onChange={onEnabled} />
      <ChannelSelect
        label={channelLabel}
        subtitle={channelHint}
        value={channelValue}
        onChange={onChannel}
        channels={channels}
        types={[0, 5]}
      />
      {showDm && onDm && (
        <Toggle label={dmLabel!} hint={dmHint!} checked={Boolean(dmEnabled)} onChange={onDm} />
      )}

      {enabled && (
        <>
          <Field label={t('format.style')}>
            <MessageFormatTabs asEmbed={asEmbed} onAsEmbed={onAsEmbed} />
          </Field>

          {!asEmbed ? (
            <div className="space-y-3">
              <Field label={t('builder.fields.title')}>
                <input
                  className={inputClass}
                  value={title}
                  onChange={(e) => set(titleKey, e.target.value)}
                  placeholder={defaults.title}
                />
              </Field>
              <Field label={t('custom.message')}>
                <PlainMessageEditor
                  value={desc}
                  onChange={(v) => set(descKey, v)}
                  vars={vars}
                  channels={channels}
                  roles={[]}
                  placeholder={defaults.desc}
                />
              </Field>
            </div>
          ) : (
            <EmbedForm
              color={color}
              colorFallback={EMBED_COLOR_DEFAULTS[colorKey]}
              onColor={(v) => set(colorKey, normalizeHex(v, EMBED_COLOR_DEFAULTS[colorKey]))}
              title={title}
              onTitle={(v) => set(titleKey, v)}
              description={desc}
              onDescription={(v) => set(descKey, v)}
              vars={vars}
              channels={channels}
              roles={[]}
              onThumbnail={() => {}}
              onFooterText={() => {}}
              footerTextValue=""
              onFooterTextValue={() => {}}
              onShowImage={() => {}}
              imageUrl=""
              onImageUrl={() => {}}
              onAuthor={() => {}}
              authorName=""
              onAuthorName={() => {}}
              parts={{ thumbnail: false, footer: false, image: false, author: false }}
              defaultTitle={defaults.title}
              defaultDescription={defaults.desc}
              messageKey={kind}
              messageLabel={messageLabel}
            />
          )}
        </>
      )}
    </Card>
  );
}

export default function WelcomePage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();
  const language = settings.guild_language;

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const welcomeEmbed = settings.welcome_as_embed !== false;
  const goodbyeEmbed = settings.goodbye_as_embed !== false;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('welcomePage.kicker')}
        title={t('welcomePage.title')}
        description={t('welcomePage.description')}
      />

      <MessageSection
        kind="welcome"
        enabled={settings.welcome_enabled === true}
        onEnabled={(v) => set('welcome_enabled', v)}
        channelValue={String(settings.welcome_channel || '')}
        onChannel={(v) => set('welcome_channel', v || null)}
        channels={channels}
        showDm
        dmEnabled={settings.welcome_dm === true}
        onDm={(v) => set('welcome_dm', v)}
        asEmbed={welcomeEmbed}
        onAsEmbed={(v) => set('welcome_as_embed', v)}
        settings={settings}
        set={set}
        language={language}
        titleKey="welcome_title"
        descKey="welcome_desc"
        colorKey="welcome_color"
        cardTitle={t('welcomePage.welcomeCard')}
        cardDesc={t('welcomePage.welcomeCardDesc')}
        enableLabel={t('welcomePage.welcomeEnable')}
        enableHint={t('welcomePage.welcomeEnableHint')}
        channelLabel={t('welcomePage.welcomeChannel')}
        channelHint={t('welcomePage.welcomeChannelHint')}
        dmLabel={t('welcomePage.welcomeDm')}
        dmHint={t('welcomePage.welcomeDmHint')}
        messageLabel={t('welcomePage.welcomeMessage')}
      />

      <MessageSection
        kind="goodbye"
        enabled={settings.goodbye_enabled === true}
        onEnabled={(v) => set('goodbye_enabled', v)}
        channelValue={String(settings.goodbye_channel || '')}
        onChannel={(v) => set('goodbye_channel', v || null)}
        channels={channels}
        asEmbed={goodbyeEmbed}
        onAsEmbed={(v) => set('goodbye_as_embed', v)}
        settings={settings}
        set={set}
        language={language}
        titleKey="goodbye_title"
        descKey="goodbye_desc"
        colorKey="goodbye_color"
        cardTitle={t('welcomePage.goodbyeCard')}
        cardDesc={t('welcomePage.goodbyeCardDesc')}
        enableLabel={t('welcomePage.goodbyeEnable')}
        enableHint={t('welcomePage.goodbyeEnableHint')}
        channelLabel={t('welcomePage.goodbyeChannel')}
        channelHint={t('welcomePage.goodbyeChannelHint')}
        messageLabel={t('welcomePage.goodbyeMessage')}
      />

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