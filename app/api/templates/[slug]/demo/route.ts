import { NextResponse } from 'next/server';
import { readTemplateJson, templateSample } from '@/lib/template-package';

type RouteContext = { params: Promise<{ slug: string }> };

const EVENTLAB_API =
  process.env.EVENTLAB_API_URL ||
  process.env.NEXT_PUBLIC_EVENTLAB_API_URL ||
  'http://localhost:4000';

type DemoBody = {
  templateId?: string;
  title?: string;
  data?: Record<string, unknown>;
};

function unwrap(field: unknown): unknown {
  if (
    field &&
    typeof field === 'object' &&
    !Array.isArray(field) &&
    ('value' in field || 'type' in field)
  ) {
    return (field as { value?: unknown }).value;
  }
  return field;
}

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

/** Prefer Nest field values when filled; otherwise fall back to package sample.json. */
function mergeDemoData(
  apiData: Record<string, unknown>,
  sample: Record<string, unknown> | null
): Record<string, unknown> {
  if (!sample) return apiData;
  const out: Record<string, unknown> = { ...sample };
  for (const [key, raw] of Object.entries(apiData)) {
    if (key === 'theme') {
      const apiTheme = unwrap(raw);
      const sampleTheme =
        sample.theme && typeof sample.theme === 'object'
          ? (sample.theme as Record<string, unknown>)
          : {};
      const themeObj =
        apiTheme && typeof apiTheme === 'object' && !Array.isArray(apiTheme)
          ? (apiTheme as Record<string, unknown>)
          : {};
      out.theme = { ...sampleTheme, ...themeObj };
      continue;
    }
    const value = unwrap(raw);
    if (!isEmpty(value)) out[key] = raw;
  }
  return out;
}

/**
 * GET /api/templates/[slug]/demo
 * Proxies Nest public template demo (not an event).
 * Shape: { slug, templateId, title, data } for BaseTemplateHost.
 */
function withPreviewTheme(data: Record<string, unknown>): Record<string, unknown> {
  const theme =
    data.theme && typeof data.theme === 'object' && !Array.isArray(data.theme)
      ? { ...(data.theme as Record<string, unknown>) }
      : {};
  for (const [key, on] of Object.entries({
    effectEnvelope: true,
    effectPetals: true,
    effectHearts: true,
    effectConfetti: true,
  })) {
    if (!(key in theme)) theme[key] = on;
  }
  return { ...data, theme: { ...theme, autoScroll: false, musicEnabled: true } };
}

function packageDemoResponse(slug: string) {
  const sample = templateSample(slug);
  if (!sample) return null;
  const meta = readTemplateJson<{ name?: string }>(slug, 'eventlab.template.json');
  return NextResponse.json({
    slug,
    templateId: slug,
    title: meta?.name || slug,
    data: withPreviewTheme(sample),
  });
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  try {
    const res = await fetch(
      `${EVENTLAB_API.replace(/\/$/, '')}/public/templates/slug/${encodeURIComponent(slug)}/demo`,
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      }
    );
    const body = (await res.json().catch(() => null)) as DemoBody | null;
    if (!res.ok) {
      const local = packageDemoResponse(slug);
      if (local) return local;
      return NextResponse.json(
        body ?? { message: `Template "${slug}" demo not found on EventLab` },
        { status: res.status }
      );
    }

    const sample = templateSample(slug);
    const data = withPreviewTheme(mergeDemoData(body?.data ?? {}, sample));

    return NextResponse.json({
      slug,
      templateId: body?.templateId || slug,
      title: body?.title || slug,
      data,
    });
  } catch (err) {
    const local = packageDemoResponse(slug);
    if (local) return local;
    return NextResponse.json(
      {
        message:
          err instanceof Error
            ? err.message
            : `Cannot reach EventLab template demo for "${slug}"`,
      },
      { status: 502 }
    );
  }
}
