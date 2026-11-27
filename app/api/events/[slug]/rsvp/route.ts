import { NextRequest, NextResponse } from 'next/server';

type RouteContext = { params: Promise<{ slug: string }> };

const EVENTLAB_API =
  process.env.EVENTLAB_API_URL ||
  process.env.NEXT_PUBLIC_EVENTLAB_API_URL ||
  'http://localhost:4000';

/**
 * POST /api/events/[slug]/rsvp — proxy open RSVP to EventLab.
 * Nest: POST /public/events/:slug/rsvp
 */
export async function POST(request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  if (!slug?.trim()) {
    return NextResponse.json({ error: 'Event slug is required.' }, { status: 400 });
  }

  const api = EVENTLAB_API.replace(/\/$/, '');
  try {
    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'Name is required.' }, { status: 400 });
    }

    const attending = typeof body.attending === 'boolean' ? body.attending : undefined;
    const guests =
      typeof body.guests === 'number'
        ? body.guests
        : typeof body.guests === 'string'
          ? Number(body.guests)
          : undefined;
    const note =
      typeof body.note === 'string'
        ? body.note.trim()
        : typeof body.message === 'string'
          ? body.message.trim()
          : undefined;

    const res = await fetch(`${api}/public/events/${encodeURIComponent(slug)}/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name,
        attending,
        guests: Number.isFinite(guests) ? guests : undefined,
        note: note || undefined,
      }),
      cache: 'no-store',
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            (payload && (payload.message || payload.error)) ||
            `RSVP failed for event "${slug}"`,
          ...((payload && typeof payload === 'object') ? payload : {}),
        },
        { status: res.status },
      );
    }

    return NextResponse.json(payload ?? { ok: true }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : `Cannot reach EventLab RSVP for slug "${slug}"`,
      },
      { status: 502 },
    );
  }
}
