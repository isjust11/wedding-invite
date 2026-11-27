import type { Metadata } from 'next';
import BaseTemplateHost from '@/components/base/BaseTemplateHost';
import { EventApiError, fetchTemplateDemo } from '@/lib/events-api';
import { fallbackInviteMetadata, metadataFromInvite } from '@/lib/invite-metadata';

type Params = Promise<{ slug: string }>;

/**
 * Template demo route (landing “xem thử”).
 * Fetches Nest GET /public/templates/slug/:slug/demo — not a published event.
 */
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const payload = await fetchTemplateDemo(slug);
    return metadataFromInvite(payload, { path: `/template/${encodeURIComponent(slug)}` });
  } catch (err) {
    if (err instanceof EventApiError) {
      return fallbackInviteMetadata(slug);
    }
    return fallbackInviteMetadata(slug);
  }
}

export default async function TemplateDemoPage({ params }: { params: Params }) {
  const { slug } = await params;
  return <BaseTemplateHost slug={slug} source="template" />;
}
