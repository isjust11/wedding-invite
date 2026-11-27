import { redirect, notFound } from 'next/navigation';

type Params = Promise<{ token: string }>;

const EVENTLAB_API =
  process.env.EVENTLAB_API_URL ||
  process.env.NEXT_PUBLIC_EVENTLAB_API_URL ||
  'http://localhost:4000';

/**
 * Short personal invite: /e/:token → /invite/{eventSlug}?to=&token=
 * Resolves Nest GET /public/e/:token
 */
export default async function GuestTokenPage({ params }: { params: Params }) {
  const { token } = await params;
  if (!token?.trim()) notFound();

  const api = EVENTLAB_API.replace(/\/$/, '');
  try {
    const res = await fetch(`${api}/public/e/${encodeURIComponent(token)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const body = (await res.json().catch(() => null)) as {
      invitationUrl?: string;
      reactInviteUrl?: string;
      invitePayload?: { slug?: string };
      guest?: { name?: string };
      data?: {
        invitationUrl?: string;
        reactInviteUrl?: string;
        invitePayload?: { slug?: string };
        guest?: { name?: string };
      };
    } | null;

    if (!res.ok) notFound();

    // Nest may return the payload directly or wrapped under `data` depending on encrypt path.
    const payload = body?.data && typeof body.data === 'object' ? body.data : body;
    const name = payload?.guest?.name?.trim();

    if (payload?.invitationUrl?.includes('/invite/')) {
      try {
        const u = new URL(payload.invitationUrl);
        redirect(`${u.pathname}${u.search}`);
      } catch {
        redirect(payload.invitationUrl);
      }
    }

    const slug = payload?.invitePayload?.slug;
    if (slug) {
      const qs = new URLSearchParams();
      if (name) qs.set('to', name);
      qs.set('token', token);
      redirect(`/invite/${encodeURIComponent(slug)}?${qs.toString()}`);
    }

    if (payload?.reactInviteUrl) {
      const url = new URL(payload.reactInviteUrl, 'http://localhost');
      if (name) url.searchParams.set('to', name);
      url.searchParams.set('token', token);
      redirect(`${url.pathname}${url.search}`);
    }
  } catch (err) {
    // Next redirect() throws; rethrow those.
    if (err && typeof err === 'object' && 'digest' in err) throw err;
  }

  notFound();
}
