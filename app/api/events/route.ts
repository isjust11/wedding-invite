import { NextResponse } from 'next/server';

const EVENTLAB_API =
  process.env.EVENTLAB_API_URL ||
  process.env.NEXT_PUBLIC_EVENTLAB_API_URL ||
  'http://localhost:3200';

/**
 * GET /api/events — proxy EventLab public list.
 * Fallback: empty list with hint if API unreachable.
 */
export async function GET() {
  try {
    const res = await fetch(`${EVENTLAB_API.replace(/\/$/, '')}/public/events`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const body = await res.json().catch(() => ({ events: [] }));
    if (!res.ok) {
      return NextResponse.json(
        {
          events: [],
          message: body?.message || `EventLab returned ${res.status}`,
          source: 'eventlab',
        },
        { status: res.status },
      );
    }
    return NextResponse.json({ ...body, source: 'eventlab' });
  } catch (err) {
    return NextResponse.json(
      {
        events: [],
        message:
          err instanceof Error
            ? err.message
            : 'Cannot reach EventLab API. Set EVENTLAB_API_URL and run codebase-admin.',
        source: 'error',
      },
      { status: 502 },
    );
  }
}
