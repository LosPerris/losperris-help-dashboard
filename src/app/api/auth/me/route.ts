import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { userAvatarUrl } from '@/lib/discord';
import { jsonPrivate } from '@/lib/httpCache';

export async function GET() {
  const session = await getSession();
  if (!session.user) {
    return NextResponse.json({ user: null });
  }
  return jsonPrivate(
    {
      user: {
        id: session.user.id,
        username: session.user.username,
        discriminator: session.user.discriminator,
        avatar: session.user.avatar,
        avatarUrl: userAvatarUrl(session.user),
      },
    },
    60
  );
}
