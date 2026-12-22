'use client';

import { useMemo, useState } from 'react';
import { canSharePictureChoices } from '@/content/pictureConflicts';
import { HELD_PHONEMES } from '@/content/phonemeTiming';
import { getPracticedPhonemes } from '@/content/progression';
import { getWordsForActivity } from '@/content/registry';
import type { ContentActivity, ContentWord, GraphemeUnit } from '@/content/types';
import { isReadyForWordChallenge, readingContrastScore } from '@/lib/learningChallenge';
import { buildChoiceSet, getBalancedAnswerIndex, shuffleSeeded } from '@/lib/roundSelector';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const wordId = (entry: ContentWord) => entry.id;

export interface LetterBankTile { id: string; unit: GraphemeUnit }

/** The word's letters plus two that do not belong, so she has to listen. */
export function buildTiles(units: readonly GraphemeUnit[], letters: readonly GraphemeUnit[], seed: string, extras = 2): LetterBankTile[] {
  const own = new Set(units.map((unit) => unit.text));
  const spare = shuffleSeeded(letters.filter((unit) => !own.has(unit.text)), `${seed}:extra`).slice(0, extras);
  const tiles = [...units, ...spare].map((unit, index) => ({ id: `${index}-${unit.text}`, unit }));
  const mixed = shuffleSeeded(tiles, `${seed}:bank`);
  const reading = mixed.filter((tile) => own.has(tile.unit.text)).map((tile) => tile.unit.text).join('');
  // Never lay the answer out already in order.
  return reading === units.map((unit) => unit.text).join('') ? mixed.reverse() : mixed;
}

/** Sounds that stretch (sss, mmm) melt into the next one; b, t and j do not. */
const startsStretchy = (word: ContentWord) => HELD_PHONEMES.has(word.units[0].phonemeId);

/**
 * Blending-coast words: only sounds she has practised, fresh ones first. Within
 * a session the easy-to-stretch words open and the harder starts come after.
 */
export function useWordRounds({ gameId, activity, count, choiceCount = 3 }: {
  gameId: string;
  activity: ContentActivity;
  count: number;
  choiceCount?: number;
}) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const practiced = useMemo(() => getPracticedPhonemes(packs, taught), [packs, taught]);
  const pool = useMemo(() => getWordsForActivity(packs, activity, practiced), [packs, activity, practiced]);
  const session = useContentSession({ gameId, historyKey: 'world3-blending-words', candidates: pool, count, getId: wordId });

  const [entries] = useState(() => [...session.items].sort((a, b) => Number(startsStretchy(b)) - Number(startsStretchy(a))));
  const [rounds] = useState(() => {
    const { soundStats } = useGameStore.getState();
    const letters = [...new Map(pool.flatMap((word) => word.units).map((unit) => [unit.text, unit])).values()];
    return entries.map((entry, index) => ({
      entry,
      choices: buildChoiceSet(entry, pool, {
        count: choiceCount,
        seed: `${session.seed}:${entry.id}:choices`,
        answerIndex: getBalancedAnswerIndex(index, choiceCount, session.seed),
        getId: wordId,
        canUseDistractor: (answer, distractor) => canSharePictureChoices(answer.text, distractor.text),
        // Words she already reads well meet closer look-alikes (pen / pin).
        distractorScore: isReadyForWordChallenge(soundStats[entry.text])
          ? (answer, distractor) => readingContrastScore(answer.text, distractor.text)
          : undefined,
      }),
      tiles: buildTiles(entry.units, letters, `${session.seed}:${entry.id}`),
    }));
  });

  return { rounds, seed: session.seed, words: entries.map((entry) => entry.text) };
}
