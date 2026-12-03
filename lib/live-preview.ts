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
  CAPTURE: 'eventlab:preview-capture',
  CAPTURE_ACK: 'eventlab:preview-capture-ack',
  CAPTURE_RESULT: 'eventlab:preview-capture-result',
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

export function isLivePreviewCapture(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const msg = data as Record<string, unknown>;
  return (
    msg.source === LIVE_PREVIEW_SOURCE_ADMIN &&
    msg.type === LIVE_PREVIEW_MSG.CAPTURE
  );
}

export function buildReadyMessage() {
  return { source: LIVE_PREVIEW_SOURCE_HOST, type: LIVE_PREVIEW_MSG.READY };
}

export function buildCaptureAckMessage() {
  return { source: LIVE_PREVIEW_SOURCE_HOST, type: LIVE_PREVIEW_MSG.CAPTURE_ACK };
}

export function buildCaptureResultMessage(
  dataUrl: string | null,
  error?: string,
) {
  return {
    source: LIVE_PREVIEW_SOURCE_HOST,
    type: LIVE_PREVIEW_MSG.CAPTURE_RESULT,
    dataUrl,
    error: error || null,
  };
}
