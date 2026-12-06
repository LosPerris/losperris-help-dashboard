import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getGuildSettings, getSupabase } from '@/lib/supabase';
import { apiFailure } from '@/lib/apiError';
import { isSnowflake } from '@/lib/snowflake';

type Ctx = { params: Promise<{ id: string }> };

const MAX = 10;

export type TranscriptRow = {
  id: number;
  channelId: string;
  channelName: string;
  title: string;
  url: string;
  messageCount: number;
  participantCount: number;
  createdAt: string | null;
};

/** Lista los últimos transcripts del servidor (+ tema actual). */
export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!isSnowflake(id)) return NextResponse.json({ error: 'Invalid guild' }, { status: 400 });
    await assertGuildAccess(id);

    const db = getSupabase();
    const [settings, { data, error }] = await Promise.all([
      getGuildSettings(id),
      db
        .from('transcripts')
        .select('id, channel_id, channel_name, title, url, message_count, participant_count, created_at')
        .eq('guild_id', id)
        .order('created_at', { ascending: false })
        .limit(MAX),
    ]);

    if (error) {
      console.error('transcripts list', error.message);
      return NextResponse.json({ error: 'No se pudieron cargar los transcripts' }, { status: 500 });
    }

    const rawTheme = String(settings.transcript_theme || 'dark');
    const theme =
      rawTheme === 'light' || rawTheme === 'midnight' || rawTheme === 'amoled' || rawTheme === 'dark'
        ? rawTheme
        : rawTheme === 'brand'
          ? 'midnight'
          : 'dark';

    const transcripts: TranscriptRow[] = (data || []).map((r) => ({
      id: Number(r.id),
      channelId: String(r.channel_id),
      channelName: String(r.channel_name || ''),
      title: String(r.title || r.channel_name || 'Transcript'),
      url: String(r.url || ''),
      messageCount: Number(r.message_count) || 0,
      participantCount: Number(r.participant_count) || 0,
      createdAt: r.created_at ? String(r.created_at) : null,
    }));

    return NextResponse.json({ transcripts, theme, max: MAX });
  } catch (e: unknown) {
    return apiFailure(e, 'transcripts get');
  }
}
