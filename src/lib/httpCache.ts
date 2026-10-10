import { NextResponse } from 'next/server';

/** Private short cache: browser may reuse; CDN must not store auth responses. */
export function jsonPrivate<T>(data: T, maxAgeSec = 30) {
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': `private, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec * 2}`,
    },
  });
}
