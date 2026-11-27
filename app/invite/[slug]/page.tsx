import type { Metadata } from 'next';
import BaseTemplateHost from '@/components/base/BaseTemplateHost';
import { EventApiError, fetchEventInvite } from '@/lib/events-api';
import { fallbackInviteMetadata, metadataFromInvite } from '@/lib/invite-metadata';

type Params = Promise<{ slug: string }>;

/**
 * Public invite route.
 * Base host fetches GET /api/events/[slug] then renders the matching template.
 */
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const payload = await fetchEventInvite(slug);
    return metadataFromInvite(payload, { path: `/invite/${encodeURIComponent(slug)}` });
  } catch (err) {
    if (err instanceof EventApiError && err.status === 404) {
      return fallbackInviteMetadata(slug);
    }
    return fallbackInviteMetadata(slug);
  }
}

export default async function InvitePage({ params }: { params: Params }) {
  const { slug } = await params;
  return <BaseTemplateHost slug={slug} />;
}
