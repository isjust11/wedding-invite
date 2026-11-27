import { NextResponse } from 'next/server';

type RouteContext = { params: Promise<{ slug: string }> };

const EVENTLAB_API =
  process.env.EVENTLAB_API_URL ||
  process.env.NEXT_PUBLIC_EVENTLAB_API_URL ||
  'http://localhost:4000';

/**
 * GET /api/events/[slug] — proxy EventLab public invite payload.
 * Shape: { slug, templateId, title, data } for BaseTemplateHost.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const api = EVENTLAB_API.replace(/\/$/, '');
  try {
    const res = await fetch(
      `${api}/public/events/${encodeURIComponent(slug)}`,
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      },
    );
    const body = await res.json().catch(() => null);
    if (res.ok) return NextResponse.json(body);

    // Legacy landing links used /invite/{templateSlug}; fall back to template demo.
    if (res.status === 404) {
      const demoRes = await fetch(
        `${api}/public/templates/slug/${encodeURIComponent(slug)}/demo`,
        {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        },
      );
      const demo = (await demoRes.json().catch(() => null)) as {
        templateId?: string;
        title?: string;
        data?: Record<string, unknown>;
      } | null;
      if (demoRes.ok && demo) {
        const data = { ...(demo.data || {}) } as Record<string, unknown>;
        const theme =
          data.theme && typeof data.theme === 'object' && !Array.isArray(data.theme)
            ? { ...(data.theme as Record<string, unknown>) }
            : {};
        data.theme = { ...theme, autoScroll: false };
        return NextResponse.json({
          slug,
          templateId: demo.templateId || slug,
          title: demo.title || slug,
          data,
        });
      }
    }

    return NextResponse.json(
      body ?? {
        message: `Event "${slug}" not found on EventLab`,
        available: [],
      },
      { status: res.status },
    );
  } catch (err) {
    return NextResponse.json(
      {
        message:
          err instanceof Error
            ? err.message
            : `Cannot reach EventLab for slug "${slug}"`,
        available: [],
      },
      { status: 502 },
    );
  }
}
