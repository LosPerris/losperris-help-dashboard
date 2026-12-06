import { NextRequest } from 'next/server';
import { proxyTranscriptHtml } from '@/lib/transcriptProxy';

type Ctx = { params: Promise<{ guildId: string; channelId: string }> };

/** https://helpbot.losperris.dev/transcripts/{guildId}/{channelId} */
export async function GET(_req: NextRequest, ctx: Ctx) {
  const { guildId, channelId } = await ctx.params;
  return proxyTranscriptHtml(guildId, channelId);
}
