/**
 * Payload contract for BaseTemplateHost.
 * Source of truth: Nest GET /public/events/:slug
 */
export type TemplateId = 'wedding-basic' | 'wedding-invite2' | string;

export type EventInvitePayload = {
  slug: string;
  templateId: TemplateId;
  title: string;
  data: Record<string, unknown>;
};
