import type { EventInvitePayload } from '@/lib/events-store';

function resolveBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '';
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  // Server-side fetch to local API during SSR / RSC
  const port = process.env.PORT ?? '3000';
  return `http://127.0.0.1:${port}`;
}

export class EventApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'EventApiError';
  }
}

async function fetchInvitePayload(
  path: string,
  slug: string,
  init?: RequestInit
): Promise<EventInvitePayload> {
  const base = resolveBaseUrl();
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new EventApiError(
      body?.message ?? `Failed to load "${slug}"`,
      res.status
    );
  }

  return res.json() as Promise<EventInvitePayload>;
}

/** Fetch published event invite — used by /invite/[slug]. */
export async function fetchEventInvite(
  slug: string,
  init?: RequestInit
): Promise<EventInvitePayload> {
  return fetchInvitePayload(`/api/events/${encodeURIComponent(slug)}`, slug, init);
}

/** Fetch template demo sample — used by /template/[slug] (landing “xem thử”). */
export async function fetchTemplateDemo(
  slug: string,
  init?: RequestInit
): Promise<EventInvitePayload> {
  return fetchInvitePayload(
    `/api/templates/${encodeURIComponent(slug)}/demo`,
    slug,
    init
  );
}
