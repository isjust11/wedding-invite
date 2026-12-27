'use client';

import { useEffect, useRef, useState } from 'react';
import BaseTemplateRenderer from '@/components/base/BaseTemplateRenderer';
import { stopAllInviteMusic, trackInviteMusic } from '@/lib/invite-music';
import { capturePreviewDataUrl } from '@/lib/capture-preview';
import type { EventInvitePayload } from '@/lib/events-store';
import {
  buildCaptureAckMessage,
  buildCaptureResultMessage,
  buildReadyMessage,
  isLivePreviewCapture,
  isLivePreviewUpdate,
} from '@/lib/live-preview';

const CAPTURE_HARD_TIMEOUT_MS = 12000;
const GATE_WAIT_SELECTOR =
  '.nh-gate, .elm-doorgate, [data-envelope-gate], [data-invite-gate], .fixed.inset-0.z-50';

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

async function waitForGate(timeoutMs = 2000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (document.querySelector(GATE_WAIT_SELECTOR)) return true;
    await sleep(50);
  }
  return !!document.querySelector(GATE_WAIT_SELECTOR);
}

/**
 * Live preview target for Admin `LivePreviewPanel` (iframe → `/preview`).
 * Admin pushes draft data via postMessage; nothing is fetched here.
 */
export default function PreviewPage() {
  const [payload, setPayload] = useState<EventInvitePayload | null>(null);
  /** Bump to remount template so envelope/gate is shown again for cover capture. */
  const [mountKey, setMountKey] = useState(0);
  const pendingCaptureRef = useRef(false);
  const captureLockRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('el-hide-scrollbar');

    const postToParent = (message: unknown) => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(message, '*');
      }
    };

    const replyCapture = (dataUrl: string | null, error?: string) => {
      postToParent(buildCaptureResultMessage(dataUrl, error));
    };

    const onMessage = (event: MessageEvent) => {
      if (isLivePreviewCapture(event.data)) {
        postToParent(buildCaptureAckMessage());
        if (captureLockRef.current) return;
        captureLockRef.current = true;
        pendingCaptureRef.current = true;
        // Remount so templates reset `opened` and show the cover/gate again.
        setMountKey((k) => k + 1);
        return;
      }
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
      // Cover capture needs the gate — force envelope on for preview.
      theme.effectEnvelope = true;
      data.theme = theme;
      setPayload({
        templateId: p.templateId as EventInvitePayload['templateId'],
        title: p.title || 'Live preview',
        slug: p.slug || 'preview',
        data,
      });
    };

    window.addEventListener('message', onMessage);
    postToParent(buildReadyMessage());
    const stopTracking = trackInviteMusic();
    return () => {
      stopTracking();
      root.classList.remove('el-hide-scrollbar');
      window.removeEventListener('message', onMessage);
    };
  }, []);

  useEffect(() => () => stopAllInviteMusic(), [payload?.templateId]);

  useEffect(() => {
    if (!pendingCaptureRef.current || !payload) return;
    pendingCaptureRef.current = false;

    let settled = false;
    const hardTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      captureLockRef.current = false;
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          buildCaptureResultMessage(
            null,
            'Capture treo trên Host (html-to-image quá lâu / DOM quá lớn)',
          ),
          '*',
        );
      }
    }, CAPTURE_HARD_TIMEOUT_MS);

    void (async () => {
      try {
        // Let React paint the remounted gate before snapshot.
        await sleep(120);
        await waitForGate();
        await sleep(80);
        const dataUrl = await capturePreviewDataUrl();
        if (settled) return;
        settled = true;
        window.clearTimeout(hardTimer);
        captureLockRef.current = false;
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(buildCaptureResultMessage(dataUrl), '*');
        }
      } catch (err) {
        if (settled) return;
        settled = true;
        window.clearTimeout(hardTimer);
        captureLockRef.current = false;
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            buildCaptureResultMessage(
              null,
              err instanceof Error ? err.message : 'Capture failed',
            ),
            '*',
          );
        }
      }
    })();
  }, [mountKey, payload]);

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

  return (
    <div id="el-preview-capture">
      <BaseTemplateRenderer key={mountKey} payload={payload} />
    </div>
  );
}
