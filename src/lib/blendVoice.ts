'use client';

import { duckMusic, getAudio, nativeAudioHeard, playNativeAudio, stopNativeAudio, unduckMusic } from './audio';
import { shouldUseNativeMediaAudio } from './audioPlatform';
import { stopSpeaking } from './speech';
import { useGameStore } from './store';
import { HELD_PHONEMES } from '@/content/phonemeTiming';

/**
 * The voice under the child's finger while they slide across a word.
 *
 * Entering a letter starts its sound and melts the previous one into it, so
 * s-a-t runs together. Lifting the finger stops the sound.
 * Clips come from the approved recordings via scripts/build-slide-audio.mjs.
 */
const MELT_MS = 70;
const clipPath = (phonemeId: string) => `slide/${phonemeId}.mp3`;

export function preloadBlend(phonemeIds: readonly string[]): void {
  // Apple mobile assigns one shared media element right before playback.
  if (shouldUseNativeMediaAudio()) return;
  phonemeIds.forEach((id) => getAudio(clipPath(id)));
}

export function createBlendVoice() {
  let active: { src: string; id: number; held: boolean } | null = null;
  let ducked = false;

  const melt = () => {
    if (!active) return;
    const { src, id, held } = active;
    active = null;
    // Stop sounds (t, p, b) are already over in a blink: let them finish.
    if (!held) return;
    const sound = getAudio(src);
    sound.fade(sound.volume(id) as number, 0, MELT_MS, id);
    setTimeout(() => sound.stop(id), MELT_MS + 20);
  };

  return {
    /** The finger arrived on a letter. */
    enter(phonemeId: string) {
      const { soundEnabled, volume } = useGameStore.getState();
      if (!soundEnabled) return;
      if (!ducked) {
        ducked = true;
        stopSpeaking();
        duckMusic();
      }
      const src = clipPath(phonemeId);
      if (shouldUseNativeMediaAudio()) {
        void playNativeAudio(`/audio/${src}`, 'speech', { waitForEnd: false }).catch(() => undefined);
        return;
      }
      melt();
      const sound = getAudio(src);
      const id = sound.play();
      sound.volume(volume, id);
      active = { src, id, held: HELD_PHONEMES.has(phonemeId) };
    },
    /** Whether the current sound has been audible long enough to move on. */
    heard() {
      return !useGameStore.getState().soundEnabled || !shouldUseNativeMediaAudio() || nativeAudioHeard('speech', 0.15);
    },
    /** The finger lifted, or the word is finished. */
    stop() {
      if (shouldUseNativeMediaAudio()) stopNativeAudio('speech');
      else melt();
      if (ducked) {
        ducked = false;
        unduckMusic();
      }
    },
  };
}
