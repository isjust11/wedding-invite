'use client';

import type { EventInvitePayload } from '@/lib/events-store';
import { resolveTemplate } from '@/components/base/template-registry';

/**
 * Pure renderer: receives API payload, picks template, passes data down.
 * No fetching here — BaseTemplateHost / server page owns the API call.
 */
export default function BaseTemplateRenderer({
  payload,
}: {
  payload: EventInvitePayload;
}) {
  const Template = resolveTemplate(payload.templateId);

  if (!Template) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium uppercase tracking-widest text-stone-500">
            Unknown template
          </p>
          <h1 className="mt-2 font-serif text-2xl text-stone-900">
            {payload.templateId}
          </h1>
          <p className="mt-3 text-sm text-stone-600">
            Template chưa được đăng ký trong TEMPLATE_REGISTRY.
          </p>
        </div>
      </div>
    );
  }

  return <Template key={payload.templateId} data={payload.data} eventSlug={payload.slug} />;
}
