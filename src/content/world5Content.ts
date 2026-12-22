export interface DecoderRound {
  word: string;
  units: string[];
  distractors: string[];
}

// Pure authored data so the build-time validator checks every decoder picture,
// distractor, grapheme unit, and static audio dependency.
export const WORLD_5_DECODER_ROUNDS: DecoderRound[] = [
  { word: 'ship', units: ['sh', 'i', 'p'], distractors: ['shop', 'fish'] },
  { word: 'shop', units: ['sh', 'o', 'p'], distractors: ['ship', 'fish'] },
  { word: 'fish', units: ['f', 'i', 'sh'], distractors: ['ship', 'shop'] },
  // Four sounds, all from the first letters she learned. Each has a shorter
  // look-alike, so she has to blend right to the end of the word.
  { word: 'nest', units: ['n', 'e', 's', 't'], distractors: ['net', 'tent'] },
  { word: 'tent', units: ['t', 'e', 'n', 't'], distractors: ['ten', 'nest'] },
];
