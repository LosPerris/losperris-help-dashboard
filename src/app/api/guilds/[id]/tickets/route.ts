import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getGuildSettings, getSupabase, patchGuildSettings } from '@/lib/supabase';
import {
  DiscordApiError,
  deleteChannelMessage,
  fetchChannelMessage,
  fetchGuildChannels,
  fetchGuildInfo,
  fetchGuildRoles,
  guildIconUrl,
  sendChannelMessage,
} from '@/lib/discord';
import { isSnowflake } from '@/lib/snowflake';
import { apiFailure } from '@/lib/apiError';
import {
  MAX_PANELS,
  MAX_PANEL_JSON,
  buildPanelMessage,
  findTextChannel,
  legacyPanelKey,
  listPanels,
  messageHasTicketButton,
  normalizePanelConfig,
  panelKey,
  validatePanelRefs,
} from '@/lib/tickets';

type Ctx = { params: Promise<{ id: string }> };

const TICKET_COLUMNS = 'ticket_id, channel_id, user_id, created_at, closed_at';

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

function readConfig(body: unknown): Record<string, unknown> | null {
  const config = (body as { config?: unknown } | null)?.config;
  if (!config || typeof config !== 'object' || Array.isArray(config)) return null;
  return config as Record<string, unknown>;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const settings = await getGuildSettings(id);
    const { data: tickets, error } = await getSupabase()
      .from('tickets')
      .select(TICKET_COLUMNS)
      .eq('guild_id', id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) console.error('tickets list', error.message);

    return NextResponse.json({
      panels: listPanels(settings),
      tickets: tickets || [],
      maxPanels: MAX_PANELS,
    });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets get');
  }
}

/** Crea un panel nuevo: envía el embed al canal y guarda la config. */
export async function POST(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = await req.json().catch(() => null);
  const channelId = (body as { channelId?: unknown } | null)?.channelId;
  const config = readConfig(body);

  if (typeof channelId !== 'string' || !isSnowflake(channelId)) return badRequest('Elige un canal');
  if (!config) return badRequest('config required');

  try {
    const [settings, channels, roles, guild] = await Promise.all([
      getGuildSettings(id),
      fetchGuildChannels(id),
      fetchGuildRoles(id),
      fetchGuildInfo(id),
    ]);
    if (listPanels(settings).length >= MAX_PANELS) return badRequest(`Máximo ${MAX_PANELS} paneles`);

    const ch = findTextChannel(channels, channelId);
    if (!ch) return badRequest('Canal no encontrado');

    const normalized = normalizePanelConfig(config, { id: ch.id, name: ch.name });
    const invalid = validatePanelRefs(normalized, roles, channels);
    if (invalid) return badRequest(invalid);

    const serialized = JSON.stringify(normalized);
    if (serialized.length > MAX_PANEL_JSON) return badRequest('config is too long');

    let msg: { id: string };
    try {
      msg = await sendChannelMessage(
        channelId,
        buildPanelMessage({
          language: settings.guild_language,
          guildName: guild.name,
          iconUrl: guildIconUrl(guild, 128),
          color: normalized.color_embed!,
        })
      );
    } catch (e: unknown) {
      if (e instanceof DiscordApiError && (e.status === 403 || e.status === 404)) {
        return badRequest('No se pudo enviar el panel. Revisa que el bot pueda escribir en ese canal.');
      }
      throw e;
    }

    if (!msg?.id || !isSnowflake(msg.id)) {
      return NextResponse.json({ error: 'Discord no devolvió el mensaje' }, { status: 502 });
    }

    try {
      await patchGuildSettings(id, { [panelKey(msg.id)]: serialized });
    } catch (e) {
      await deleteChannelMessage(channelId, msg.id).catch(() => {});
      throw e;
    }

    return NextResponse.json({ ok: true, panel: { messageId: msg.id, config: normalized } });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets create');
  }
}

/** Guarda, vincula (`link`) o quita (`delete`) la config de un panel. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = (await req.json().catch(() => null)) as {
    messageId?: unknown;
    channelId?: unknown;
    delete?: boolean;
    link?: boolean;
  } | null;
  const messageId = body?.messageId;
  if (typeof messageId !== 'string' || !isSnowflake(messageId)) return badRequest('messageId required');

  const key = panelKey(messageId);
  const legacyKey = legacyPanelKey(messageId);

  try {
    if (body?.delete) {
      await patchGuildSettings(id, { [key]: null, [legacyKey]: null });
      return NextResponse.json({ ok: true });
    }

    const config = readConfig(body);
    if (!config) return badRequest('config required');

    const [settings, channels, roles] = await Promise.all([
      getGuildSettings(id),
      fetchGuildChannels(id),
      fetchGuildRoles(id),
    ]);
    const existing = listPanels(settings);
    const isNew = !existing.some((p) => p.messageId === messageId);
    if (isNew && !body?.link) return badRequest('Ese panel no existe. Vincúlalo primero.');
    if (isNew && existing.length >= MAX_PANELS) return badRequest(`Máximo ${MAX_PANELS} paneles`);

    let channelMeta: { id: string; name: string } | undefined;
    const channelId = body?.channelId;
    if (channelId != null && channelId !== '') {
      if (typeof channelId !== 'string' || !isSnowflake(channelId)) return badRequest('channelId inválido');
      const ch = findTextChannel(channels, channelId);
      if (!ch) return badRequest('Canal no encontrado en el servidor');
      channelMeta = { id: ch.id, name: ch.name };
    }

    if (body?.link) {
      if (!channelMeta) return badRequest('Elige el canal del panel');
      try {
        const msg = await fetchChannelMessage(channelMeta.id, messageId);
        if (!messageHasTicketButton(msg)) {
          return badRequest(
            'Ese mensaje no es un panel de tickets (falta el botón). Usa /ticket panel o el ID del mensaje del panel.'
          );
        }
      } catch (e: unknown) {
        if (e instanceof DiscordApiError && (e.status === 404 || e.status === 403)) {
          return badRequest(
            'No se encontró el mensaje. Copia el ID del mensaje del panel y el canal correcto (el bot debe poder leerlo).'
          );
        }
        throw e;
      }
    }

    const normalized = normalizePanelConfig(config, channelMeta);
    const invalid = validatePanelRefs(normalized, roles, channels);
    if (invalid) return badRequest(invalid);

    const serialized = JSON.stringify(normalized);
    if (serialized.length > MAX_PANEL_JSON) return badRequest('config is too long');

    await patchGuildSettings(id, { [key]: serialized, [legacyKey]: null });
    return NextResponse.json({ ok: true, panel: { messageId, config: normalized } });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets patch');
  }
}
