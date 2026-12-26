'use client';

import { useEffect, useState } from 'react';
import {
  EventApiError,
  fetchEventInvite,
  fetchTemplateDemo,
} from '@/lib/events-api';
import type { EventInvitePayload } from '@/lib/events-store';
import { stopAllInviteMusic } from '@eventlab/effects';
import BaseTemplateRenderer from '@/components/base/BaseTemplateRenderer';

type Status =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; status?: number }
  | { kind: 'ready'; payload: EventInvitePayload };

export type InviteSource = 'event' | 'template';

/**
 * Base host: gọi API theo slug → chọn template tương ứng → truyền data xuống.
 * - event: GET /api/events/:slug (thiệp đã publish)
 * - template: GET /api/templates/:slug/demo (xem thử mẫu)
 */
export default function BaseTemplateHost({
  slug,
  source = 'event',
  /** Optional: bump to re-fetch (demo / after admin edit). */
  refreshKey = 0,
}: {
  slug: string;
  source?: InviteSource;
  refreshKey?: number;
}) {
  const [status, setStatus] = useState<Status>({ kind: 'loading' });

  // Hide vertical scrollbar inside phone-frame / catalog demos (scroll still works).
  useEffect(() => {
    if (source !== 'template') return;
    const root = document.documentElement;
    root.classList.add('el-hide-scrollbar');
    return () => root.classList.remove('el-hide-scrollbar');
  }, [source]);

  useEffect(() => () => stopAllInviteMusic(), []);

  useEffect(() => {
    let cancelled = false;
    setStatus({ kind: 'loading' });

    const loader = source === 'template' ? fetchTemplateDemo : fetchEventInvite;
    loader(slug)
      .then((payload) => {
        if (!cancelled) setStatus({ kind: 'ready', payload });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof EventApiError) {
          setStatus({
            kind: 'error',
            message: err.message,
            status: err.status,
          });
        } else {
          setStatus({
            kind: 'error',
            message: err instanceof Error ? err.message : 'Unknown error',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slug, source, refreshKey]);

  if (status.kind === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-sage-300 border-t-sage-800" />
          <p className="font-serif text-sage-700">Đang tải thiệp…</p>
          <p className="mt-1 font-mono text-xs text-sage-500">
            {source === 'template'
              ? `GET /api/templates/${slug}/demo`
              : `GET /api/events/${slug}`}
          </p>
        </div>
      </div>
    );
  }

  if (status.kind === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium uppercase tracking-widest text-red-500">
            {status.status ?? 'Error'}
          </p>
          <h1 className="mt-2 font-serif text-2xl text-stone-900">
            {source === 'template'
              ? 'Không tải được mẫu thiệp'
              : 'Không tải được event'}
          </h1>
          <p className="mt-3 text-sm text-stone-600">{status.message}</p>
          <p className="mt-4 font-mono text-xs text-stone-400">slug: {slug}</p>
        </div>
      </div>
    );
  }

  return <BaseTemplateRenderer payload={status.payload} />;
}
