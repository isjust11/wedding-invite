import { NextResponse } from 'next/server';

/**
 * Legacy Supabase RSVP endpoint — no longer used.
 * Open RSVP is per event slug: POST /api/events/[slug]/rsvp → Nest /public/events/:slug/rsvp.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        'Deprecated. Use POST /api/events/{eventSlug}/rsvp so RSVP is stored under that event.',
    },
    { status: 410 },
  );
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
