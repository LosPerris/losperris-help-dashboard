import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { writeRateLimit } from '@/lib/rateLimit';
import { isDashboardOwner } from '@/lib/owner';

type Ctx = { params: Promise<{ id: string }> };

/** Permissions the Help bot uses: mod, channels, messages, voice. */
const BOT_PERMISSIONS = [
  1, // Kick Members
  2, // Ban Members
  4, // Manage Channels
  6, // Add Reactions
  10, // View Channel
  11, // Send Messages
  13, // Manage Messages
  14, // Embed Links
  15, // Attach Files
  16, // Read Message History
  20, // Connect
  21, // Speak
  24, // Move Members
  26, // Change Nickname
  28, // Manage Roles
  40, // Moderate Members (timeout)
].reduce((sum, bit) => sum | (BigInt(1) << BigInt(bit)), BigInt(0));

export async function POST(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;
  if (!isDashboardOwner(access.user.id)) {
    return NextResponse.json({ error: 'Solo el dueño del bot puede crear este enlace' }, { status: 403 });
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: 'Falta la aplicación del bot' }, { status: 500 });

  const params = new URLSearchParams({
    client_id: clientId,
    permissions: BOT_PERMISSIONS.toString(),
    scope: 'bot applications.commands',
  });

  return NextResponse.json({
    invite: { url: `https://discord.com/oauth2/authorize?${params}` },
  });
}
