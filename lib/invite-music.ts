'use client';

const STORE_KEY = '__eventlabInviteMusicPlayers';
const PATCH_FLAG = '__eventlabInviteAudioPatched';

type AudioWindow = Window & {
  Audio: typeof Audio;
  [PATCH_FLAG]?: boolean;
};

function playerStore(): Set<HTMLAudioElement> {
  const root = globalThis as typeof globalThis & {
    [STORE_KEY]?: Set<HTMLAudioElement>;
  };
  if (!root[STORE_KEY]) root[STORE_KEY] = new Set();
  return root[STORE_KEY];
}

function release(audio: HTMLAudioElement) {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  playerStore().delete(audio);
}

/** Pause every invite track created while preview or a template route is open. */
export function stopAllInviteMusic() {
  for (const audio of [...playerStore()]) release(audio);
}

/**
 * Track `new Audio()` from invite templates.
 * Hosting may install `@eventlab/effects` from GitHub, which does not export
 * `stopAllInviteMusic`, so the host owns start/stop for route changes.
 */
export function trackInviteMusic() {
  if (typeof window === 'undefined') return () => {};

  const root = window as AudioWindow;
  if (!root[PATCH_FLAG]) {
    const NativeAudio = root.Audio;
    const PatchedAudio = function PatchedAudio(src?: string) {
      const audio = src === undefined ? new NativeAudio() : new NativeAudio(src);
      playerStore().add(audio);
      return audio;
    } as unknown as typeof Audio;
    PatchedAudio.prototype = NativeAudio.prototype;
    root.Audio = PatchedAudio;
    root[PATCH_FLAG] = true;
  }

  return () => {
    stopAllInviteMusic();
  };
}
