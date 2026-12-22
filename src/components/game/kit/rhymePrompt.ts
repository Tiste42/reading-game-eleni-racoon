import type { SpeechPart } from '@/lib/useGameSpeech';

/** Targets whose whole question was recorded. Never cut one up to make another. */
const RECORDED_QUESTIONS = new Set(['cat', 'bug', 'log', 'hen', 'pin']);

/** Whole recordings that show what rhyming is. */
const EXAMPLES: ReadonlyArray<readonly [string, string]> = [
  ['cat', 'hat'], ['bug', 'mug'], ['log', 'dog'], ['hen', 'ten'], ['pin', 'bin'],
];

/** The end of a word, from its vowel on: enough to tell rhyme families apart. */
const ending = (word: string) => word.replace(/^[^aeiou]+/, '');

/**
 * Asks for a rhyme using complete recordings only. With `example`, Eleni first
 * shows a rhyming pair from a different family, so it never gives the answer.
 */
export function rhymePrompt(
  target: string,
  choices: readonly string[],
  example = !RECORDED_QUESTIONS.has(target),
): SpeechPart[] {
  const recorded = RECORDED_QUESTIONS.has(target);
  const heard = new Set([target, ...choices].map(ending));
  const pair = EXAMPLES.find(([first]) => !heard.has(ending(first)));
  const parts: SpeechPart[] = [];
  if (example && pair) parts.push({ say: `${pair[0]} and ${pair[1]} rhyme! Listen: ${pair[0]}... ${pair[1]}!` }, { pause: 350 });
  parts.push({ say: recorded ? `What rhymes with ${target}?` : target });
  return parts;
}
