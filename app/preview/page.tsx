'use client';

import { useEffect, useState } from 'react';
import BaseTemplateRenderer from '@/components/base/BaseTemplateRenderer';
import type { EventInvitePayload } from '@/lib/events-store';
import { buildReadyMessage, isLivePreviewUpdate } from '@/lib/live-preview';

/**
 * Live preview target for Admin `LivePreviewPanel` (iframe → `/preview`).
 * Admin pushes draft data via postMessage; nothing is fetched here.
 */
export default function PreviewPage() {
  const [payload, setPayload] = useState<EventInvitePayload | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('el-hide-scrollbar');

    const onMessage = (event: MessageEvent) => {
      if (!isLivePreviewUpdate(event.data)) return;
      const p = event.data.payload;
      const data = { ...(p.data || {}) } as Record<string, unknown>;
      const theme =
        data.theme && typeof data.theme === 'object' && !Array.isArray(data.theme)
          ? { ...(data.theme as Record<string, unknown>) }
          : {};
      // Ensure catalog defaults so petals/hearts/confetti are not dropped when keys are missing.
      for (const [key, on] of Object.entries({
        effectEnvelope: true,
        effectPetals: true,
        effectHearts: true,
        effectConfetti: true,
      })) {
        if (!(key in theme)) theme[key] = on;
      }
      data.theme = theme;
      setPayload({
        templateId: p.templateId as EventInvitePayload['templateId'],
        title: p.title || 'Live preview',
        slug: p.slug || 'preview',
        data,
      });
    };

    window.addEventListener('message', onMessage);
    // Tell Admin we're listening so it can push the current draft.
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(buildReadyMessage(), '*');
    }
    return () => {
      root.classList.remove('el-hide-scrollbar');
      window.removeEventListener('message', onMessage);
    };
  }, []);

  if (!payload) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-sage-300 border-t-sage-800" />
          <p className="font-serif text-sage-700">Đang chờ dữ liệu preview…</p>
        </div>
      </div>
    );
  }

  return <BaseTemplateRenderer payload={payload} />;
}
