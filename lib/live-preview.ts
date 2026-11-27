/**
 * postMessage contract shared with Admin `codebase_admin_fe/lib/live-preview.ts`.
 * Keep both files in sync.
 */
export const LIVE_PREVIEW_SOURCE_ADMIN = 'eventlab-admin' as const;
export const LIVE_PREVIEW_SOURCE_HOST = 'eventlab-host' as const;

export const LIVE_PREVIEW_MSG = {
  UPDATE: 'eventlab:live-preview',
  READY: 'eventlab:preview-ready',
  REQUEST: 'eventlab:preview-request',
} as const;

export type LivePreviewPayload = {
  templateId: string;
  title?: string;
  slug?: string;
  data: Record<string, unknown>;
};

export function isLivePreviewUpdate(
  data: unknown,
): data is { source: string; type: string; payload: LivePreviewPayload } {
  if (!data || typeof data !== 'object') return false;
  const msg = data as Record<string, unknown>;
  return (
    msg.source === LIVE_PREVIEW_SOURCE_ADMIN &&
    msg.type === LIVE_PREVIEW_MSG.UPDATE &&
    !!msg.payload &&
    typeof msg.payload === 'object'
  );
}

export function buildReadyMessage() {
  return { source: LIVE_PREVIEW_SOURCE_HOST, type: LIVE_PREVIEW_MSG.READY };
}
