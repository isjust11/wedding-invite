'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import BaseTemplateHost from '@/components/base/BaseTemplateHost';

type EventListItem = {
  slug: string;
  templateId: string;
  title: string;
};

export default function DemoPage() {
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [slug, setSlug] = useState('minh-anh-hoang-nam');
  const [apiJson, setApiJson] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [listError, setListError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch('/api/events');
      const body = (await res.json()) as { events: EventListItem[] };
      setEvents(body.events);
      setListError(null);
      if (body.events.length && !body.events.some((e) => e.slug === slug)) {
        setSlug(body.events[0].slug);
      }
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'List failed');
    }
  }, [slug]);

  const loadPayloadPreview = useCallback(async (nextSlug: string) => {
    const res = await fetch(`/api/events/${encodeURIComponent(nextSlug)}`);
    const body = await res.json();
    setApiJson(JSON.stringify(body, null, 2));
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    void loadPayloadPreview(slug);
  }, [slug, refreshKey, loadPayloadPreview]);

  const selectSlug = (next: string) => {
    setSlug(next);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-stone-500">
              Base host · API → template
            </p>
            <h1 className="font-serif text-xl text-stone-900">
              BaseTemplateHost demo
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/invite/${slug}`}
              className="rounded-full border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50"
            >
              /invite/{slug}
            </Link>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="rounded-full bg-stone-900 px-4 py-2 text-sm text-white hover:bg-stone-800"
            >
              Re-fetch API
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-0 lg:grid-cols-[380px_1fr]">
        <aside className="border-r border-stone-200 bg-white p-4 lg:sticky lg:top-[65px] lg:h-[calc(100vh-65px)] lg:overflow-y-auto">
          <section className="mb-6">
            <h2 className="mb-2 text-sm font-semibold text-stone-800">
              1. Event từ API
            </h2>
            {listError ? (
              <p className="text-xs text-red-600">{listError}</p>
            ) : null}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-500">
              Nguồn: EventLab <code className="rounded bg-stone-100 px-1">GET /public/events</code>{' '}
              (qua proxy <code className="rounded bg-stone-100 px-1">/api/events</code>)
            </p>
            <button
              type="button"
              onClick={() => void loadList()}
              className="rounded-full border border-stone-300 px-3 py-1 text-xs text-stone-700 hover:bg-stone-50"
            >
              Refresh list
            </button>
          </div>
          <div className="space-y-2">
            {events.map((event) => (
                <button
                  key={event.slug}
                  type="button"
                  onClick={() => selectSlug(event.slug)}
                  className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                    slug === event.slug
                      ? 'border-sage-600 bg-sage-50'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="text-sm font-medium text-stone-900">
                    {event.title}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-stone-500">
                    slug={event.slug}
                  </div>
                  <div className="font-mono text-[10px] text-stone-500">
                    templateId={event.templateId}
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="mb-6">
            <h2 className="mb-2 text-sm font-semibold text-stone-800">
              2. Flow
            </h2>
            <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-stone-600">
              <li>
                <code className="rounded bg-stone-100 px-1">BaseTemplateHost</code>{' '}
                gọi <code className="rounded bg-stone-100 px-1">GET /api/events/[slug]</code>
              </li>
              <li>
                Nhận <code className="rounded bg-stone-100 px-1">templateId</code> +{' '}
                <code className="rounded bg-stone-100 px-1">data</code>
              </li>
              <li>
                <code className="rounded bg-stone-100 px-1">TEMPLATE_REGISTRY</code>{' '}
                chọn component
              </li>
              <li>Truyền <code className="rounded bg-stone-100 px-1">data</code> xuống template</li>
            </ol>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold text-stone-800">
              3. Response API
            </h2>
            <pre className="max-h-[360px] overflow-auto rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-[10px] leading-relaxed text-stone-700">
              {apiJson || '…'}
            </pre>
          </section>
        </aside>

        <section className="min-w-0 bg-cream-50">
          <div className="border-b border-stone-200 bg-white px-4 py-2 font-mono text-xs text-stone-500">
            BaseTemplateHost slug={slug} refreshKey={refreshKey}
          </div>
          <BaseTemplateHost slug={slug} refreshKey={refreshKey} />
        </section>
      </div>
    </div>
  );
}
