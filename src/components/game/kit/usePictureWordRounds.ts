'use client';

import { useMemo } from 'react';
import { isWorld4PictureRoundSafe, isWorld4RoundDecodable, WORLD_4_PICTURE_ROUNDS, type World4PictureRound } from '@/content/world4Content';
import { useGameStore } from '@/lib/store';

/** Castle words she can already sound out, with pictures she can name. */
export function usePictureWordCandidates(keep?: (round: World4PictureRound) => boolean): World4PictureRound[] {
  const taught = useGameStore((state) => state.taughtPhonemes);
  return useMemo(() => {
    const known = new Set(taught);
    return WORLD_4_PICTURE_ROUNDS.filter((round) =>
      isWorld4PictureRoundSafe(round) && isWorld4RoundDecodable(round, known) && (keep?.(round) ?? true));
  }, [taught, keep]);
}

export const pictureRoundId = (round: World4PictureRound) => round.word;

/** Castle words use one letter per sound. */
export const letterUnits = (word: string) => word.split('').map((text) => ({ text, phonemeId: text }));
