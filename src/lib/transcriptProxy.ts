import { NextResponse } from 'next/server';
import { isSnowflake } from '@/lib/snowflake';

const BUCKET = 'ticket-transcripts';

function storagePublicUrl(guildId: string, channelId: string) {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  if (!base) return null;
  return `${base}/storage/v1/object/public/${BUCKET}/${guildId}/${channelId}.html`;
}

/** Sirve el HTML público del transcript desde Storage. */
export async function proxyTranscriptHtml(guildId: string, channelId: string): Promise<NextResponse> {
  if (!isSnowflake(guildId) || !isSnowflake(channelId)) {
    return new NextResponse('Transcript no encontrado', { status: 404 });
  }

  const origin = storagePublicUrl(guildId, channelId);
  if (!origin) {
    return new NextResponse('Storage no configurado', { status: 500 });
  }

  try {
    const upstream = await fetch(origin, {
      next: { revalidate: 60 },
      headers: { Accept: 'text/html' },
    });

    if (!upstream.ok) {
      return new NextResponse('Transcript no encontrado', { status: 404 });
    }

    const html = await upstream.text();
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (e) {
    console.error('transcript proxy', e);
    return new NextResponse('Error al cargar el transcript', { status: 502 });
  }
}
