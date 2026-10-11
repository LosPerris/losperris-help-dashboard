import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { userAvatarUrl } from '@/lib/discord';
import { jsonPrivate } from '@/lib/httpCache';
import { isDashboardOwner } from '@/lib/owner';

export async function GET() {
  const session = await getSession();
  if (!session.user?.refreshToken) {
    // Clearing the cookie stops the middleware from bouncing "/" back to "/dashboard".
    session.destroy();
    return NextResponse.json({ user: null }, { headers: { 'Cache-Control': 'no-store' } });
  }
  return jsonPrivate(
    {
      user: {
        id: session.user.id,
        username: session.user.username,
        discriminator: session.user.discriminator,
        avatar: session.user.avatar,
        avatarUrl: userAvatarUrl(session.user),
        /** Server-computed; UI must not invent this client-side. */
        isOwner: isDashboardOwner(session.user.id),
      },
    },
    60
  );
}
