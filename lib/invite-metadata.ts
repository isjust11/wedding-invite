import type { Metadata } from 'next';
import type { EventInvitePayload } from '@/lib/events-store';

function unwrap(field: unknown): unknown {
  if (
    field &&
    typeof field === 'object' &&
    !Array.isArray(field) &&
    ('value' in field || 'type' in field || 'defaul' in field)
  ) {
    const obj = field as { value?: unknown; defaul?: unknown };
    return obj.value ?? obj.defaul;
  }
  return field;
}

function text(field: unknown): string {
  const value = unwrap(field);
  if (value == null) return '';
  if (typeof value === 'object') return '';
  return String(value).trim();
}

function absoluteUrl(pathOrUrl: string, siteOrigin?: string): string | undefined {
  const raw = pathOrUrl.trim();
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  const origin = (siteOrigin || process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '');
  if (!origin) return raw.startsWith('/') ? undefined : raw;
  return `${origin}${raw.startsWith('/') ? raw : `/${raw}`}`;
}

/** Build document / Open Graph metadata from a published event or template demo payload. */
export function metadataFromInvite(
  payload: EventInvitePayload,
  opts?: { path?: string; siteOrigin?: string },
): Metadata {
  const data = payload.data || {};
  const groom = text(data.groomName);
  const bride = text(data.brideName);
  const couple =
    groom && bride ? `${groom} & ${bride}` : groom || bride || payload.title || payload.slug;

  const quote = text(data.quote);
  const hosts = text(data.hosts);
  const city = text(data.city);
  const venue = text(data.venue);
  const dateDisplay = text(data.eventDateDisplay);
  const description =
    quote ||
    hosts ||
    [dateDisplay, venue || city].filter(Boolean).join(' · ') ||
    `Thiệp mời ${couple}`;

  const cover = text(data.coverImage);
  const coverUrl = cover ? absoluteUrl(cover, opts?.siteOrigin) : undefined;
  const pagePath = opts?.path || `/invite/${encodeURIComponent(payload.slug)}`;
  const pageUrl = absoluteUrl(pagePath, opts?.siteOrigin);

  return {
    title: couple,
    description,
    openGraph: {
      title: couple,
      description,
      type: 'website',
      url: pageUrl,
      ...(coverUrl
        ? {
            images: [
              {
                url: coverUrl,
                alt: couple,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: coverUrl ? 'summary_large_image' : 'summary',
      title: couple,
      description,
      ...(coverUrl ? { images: [coverUrl] } : {}),
    },
  };
}

export function fallbackInviteMetadata(slug: string): Metadata {
  return {
    title: slug || 'EventLab',
    description: 'Thiệp mời trực tuyến',
  };
}
