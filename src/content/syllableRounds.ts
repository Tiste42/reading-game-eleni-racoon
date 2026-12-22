import { selectTargets, shuffleSeeded } from '@/lib/roundSelector';
import type { SyllableWord } from './types';

interface SelectOptions {
  count: number;
  seed: string;
  recentIds?: string[];
  getId: (item: SyllableWord) => string;
}

/**
 * Half of every session is long words (3 or 4 beats), a third is 2 beats and
 * the rest 1 beat. It opens on 2 beats, then mixes the order so the count
 * cannot be guessed from the round number.
 */
export function selectSyllableWords(candidates: readonly SyllableWord[], options: SelectOptions): SyllableWord[] {
  const long = Math.ceil(options.count / 2);
  const middle = Math.min(options.count - long, Math.ceil(options.count / 3));
  const pick = (name: string, count: number, fits: (beats: number) => boolean) => (count > 0
    ? selectTargets(candidates.filter((word) => fits(word.syllables)), { ...options, count, seed: `${options.seed}:${name}` })
    : []);
  const [opener, ...twos] = pick('two', middle, (beats) => beats === 2);
  const rest = [...twos, ...pick('long', long, (beats) => beats >= 3), ...pick('one', options.count - long - middle, (beats) => beats === 1)];
  const mixed = shuffleSeeded(rest, `${options.seed}:order`);
  return opener ? [opener, ...mixed] : mixed;
}
