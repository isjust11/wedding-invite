import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import catalog from '@/components/base/template-catalog.generated.json';

type SearchParams = Promise<{ slug?: string }>;

type CatalogEntry = {
  id: string;
  name: string;
  description: string;
  packageName: string;
};

export const metadata: Metadata = {
  title: 'Mẫu thiệp',
  description: 'Danh sách mẫu thiệp mời trực tuyến của EventLab',
};

/** Allow soft back-navigation to reuse this page without re-hitting Nest for every card. */
export const revalidate = 60;

const EVENTLAB_API = (
  process.env.EVENTLAB_API_URL ||
  process.env.NEXT_PUBLIC_EVENTLAB_API_URL ||
  'http://localhost:4000'
).replace(/\/$/, '');

/** Template has a row on EventLab (Nest) — otherwise only the package sample is previewable. */
async function isOnEventLab(id: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${EVENTLAB_API}/public/templates/slug/${encodeURIComponent(id)}/demo`,
      { next: { revalidate: 60 }, signal: AbortSignal.timeout(2500) }
    );
    return res.ok;
  } catch {
    return false;
  }
}

function TemplatePreview({ id, name }: { id: string; name: string }) {
  return (
    <div className="relative mx-auto h-[440px] w-[228px] overflow-hidden rounded-[2rem] border-[6px] border-stone-900 bg-white shadow-xl">
      <div className="absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-stone-900" />
      <iframe
        src={`/template/${encodeURIComponent(id)}`}
        title={`Xem trước mẫu ${name}`}
        loading="lazy"
        tabIndex={-1}
        className="pointer-events-none absolute left-0 top-0 h-[760px] w-[384px] origin-top-left scale-[0.5625] border-0"
      />
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams?: SearchParams }) {
  const params = searchParams ? await searchParams : {};
  const slug = params.slug?.trim();
  if (slug) redirect(`/invite/${encodeURIComponent(slug)}`);

  const templates = catalog as CatalogEntry[];
  const published = await Promise.all(templates.map((t) => isOnEventLab(t.id)));

  return (
    <main className="min-h-screen bg-[#faf7f2] text-stone-800">
      <header className="border-b border-stone-200/70 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="font-serif text-lg text-stone-900">EventLab</span>
          <span className="text-xs uppercase tracking-[0.2em] text-stone-500">Invite host</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-6 pt-12">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-champagne-700">
          Thư viện mẫu
        </p>
        <h1 className="mt-2 font-serif text-3xl text-stone-900 sm:text-4xl">Mẫu thiệp mời</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">
          {templates.length} mẫu đang được cài trên host. Chọn một mẫu để xem thử với dữ liệu mẫu,
          hoặc mở thiệp thật qua đường dẫn <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">/invite/[slug]</code>.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        {templates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-600">
            Chưa có mẫu nào. Thêm dependency <code>@eventlab/template-*</code> vào{' '}
            <code>package.json</code> rồi chạy <code>npm run generate:templates</code>.
          </div>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template, index) => (
              <li
                key={template.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <Link
                  href={`/template/${encodeURIComponent(template.id)}`}
                  className="block bg-gradient-to-b from-stone-100 to-[#f3ede4] px-6 py-8"
                  aria-label={`Xem thử mẫu ${template.name}`}
                >
                  <TemplatePreview id={template.id} name={template.name} />
                </Link>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-serif text-lg leading-snug text-stone-900">{template.name}</h2>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        published[index]
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                      title={
                        published[index]
                          ? 'Mẫu đã có trên EventLab, có thể tạo sự kiện'
                          : 'Mẫu chưa được đăng trên EventLab — bản xem thử dùng dữ liệu mẫu của gói'
                      }
                    >
                      {published[index] ? 'Đã đăng' : 'Chưa đăng'}
                    </span>
                  </div>

                  {template.description ? (
                    <p className="text-sm leading-relaxed text-stone-600">{template.description}</p>
                  ) : null}

                  <p className="font-mono text-[11px] text-stone-400">{template.id}</p>

                  <div className="mt-auto pt-2">
                    <Link
                      href={`/template/${encodeURIComponent(template.id)}`}
                      className="inline-flex w-full items-center justify-center rounded-full bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-700"
                    >
                      Xem thử
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
