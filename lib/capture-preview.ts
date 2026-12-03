import { toCanvas, toJpeg, toPng } from 'html-to-image';

const GATE_SELECTOR = [
  '.nh-gate',
  '.elm-doorgate',
  '[data-envelope-gate]',
  '[data-invite-gate]',
].join(', ');

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

/**
 * Prefer the envelope / door gate overlay — catalog thumbnails show the cover, not the open invite.
 */
function pickCaptureNode(): HTMLElement {
  const gate =
    document.querySelector<HTMLElement>(GATE_SELECTOR) ||
    document.querySelector<HTMLElement>('.fixed.inset-0.z-50');
  if (gate) return gate;

  // Fallback: invite root / preview wrapper if template has no gate.
  return (
    document.querySelector<HTMLElement>('#el-preview-capture') ||
    document.querySelector<HTMLElement>('.el-invite-root') ||
    document.querySelector<HTMLElement>('#__next') ||
    document.body
  );
}

function measureNode(node: HTMLElement) {
  const rect = node.getBoundingClientRect();
  // Cover is viewport-sized; prefer the visible phone frame, not a long scroll.
  const width = Math.ceil(
    Math.max(node.clientWidth, rect.width, window.innerWidth, 1),
  );
  const height = Math.ceil(
    Math.max(node.clientHeight, rect.height, window.innerHeight, 1),
  );
  return {
    width: Math.min(width, 480),
    height: Math.min(height, 900),
  };
}

function sanitizeClone(doc: Document) {
  doc.querySelectorAll('script, noscript, iframe').forEach((el) => el.remove());
  doc.querySelectorAll('link[rel="stylesheet"]').forEach((el) => {
    const href = el.getAttribute('href') || '';
    if (href.startsWith('http') && !href.includes(window.location.host)) {
      el.remove();
    }
  });
  doc.querySelectorAll('img').forEach((img) => {
    if (!(img instanceof HTMLImageElement)) return;
    if (!img.complete || img.naturalWidth === 0) {
      img.style.visibility = 'hidden';
    }
  });
}

/** 1×1 transparent PNG — keeps failed/cross-origin images from aborting snapshot. */
const IMAGE_PLACEHOLDER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/**
 * Snapshot only the invite cover / gate for Admin catalog thumbnails.
 * Does not open the envelope — body content stays unmounted / ignored.
 */
export async function capturePreviewDataUrl(): Promise<string> {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  await sleep(80);

  const node = pickCaptureNode();
  if (!node) {
    throw new Error('Missing capture node');
  }

  const { width, height } = measureNode(node);

  const sized = {
    cacheBust: true,
    pixelRatio: 1,
    backgroundColor: '#ffffff',
    skipFonts: true,
    imagePlaceholder: IMAGE_PLACEHOLDER,
    width,
    height,
    style: {
      width: `${width}px`,
      height: `${height}px`,
      overflow: 'hidden',
      transform: 'none',
      margin: '0',
    },
    filter: (el: HTMLElement) => {
      if (!(el instanceof HTMLElement)) return true;
      if (el.id === '__next-build-watcher') return false;
      if (el.tagName === 'SCRIPT' || el.tagName === 'NOSCRIPT') return false;
      // Exclude opened invite body if somehow present beside the gate.
      if (el.classList.contains('nh-column')) return false;
      if (el.id === 'nh-main') return false;
      return true;
    },
    onclone: (doc: Document, cloned: HTMLElement) => {
      sanitizeClone(doc);
      cloned.style.width = `${width}px`;
      cloned.style.height = `${height}px`;
      cloned.style.overflow = 'hidden';
      // Drop invite body siblings from the clone so only the cover paints.
      cloned.querySelectorAll('.nh-column, #nh-main, [data-invite-content]').forEach((el) => {
        el.remove();
      });
    },
  };

  const attempts: Array<() => Promise<string>> = [
    async () => toPng(node, sized),
    async () => toJpeg(node, { ...sized, quality: 0.92 }),
    async () => {
      const canvas = await toCanvas(node, sized);
      return canvas.toDataURL('image/jpeg', 0.92);
    },
  ];

  let lastError: unknown;
  for (const run of attempts) {
    try {
      const dataUrl = await run();
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        return dataUrl;
      }
      lastError = new Error(`Unexpected capture payload: ${typeof dataUrl}`);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Capture failed');
}
