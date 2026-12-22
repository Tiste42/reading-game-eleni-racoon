'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import Draggable from '@/components/game/kit/Draggable';
import { ElenisTurn, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { pictureRoundId, usePictureWordCandidates } from '@/components/game/kit/usePictureWordRounds';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import type { World4PictureRound } from '@/content/world4Content';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const BLOOMS = ['#FF6FA3', '#FFC22E', '#8B7BF0', '#FF8A4C', '#4CC3D9', '#F25F7A'];
const hasMiddleVowel = (round: World4PictureRound) => round.word.length === 3 && VOWELS.includes(round.word[1]);

interface Props { worldId: number; onComplete: () => void }

function Bloom({ color, className = '' }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={className}>
      {[0, 72, 144, 216, 288].map((turn) => <ellipse key={turn} cx="30" cy="15" rx="10" ry="14" fill={color} transform={`rotate(${turn} 30 30)`} />)}
      <circle cx="30" cy="30" r="8" fill="#FFF3C4" />
    </svg>
  );
}

/** The middle sound has gone missing. Plant the right one and the word blooms. */
export default function GardenGrow({ worldId, onComplete }: Props) {
  const candidates = usePictureWordCandidates(hasMiddleVowel);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const masterWord = useGameStore((state) => state.masterWord);
  const session = useContentSession({
    gameId: 'garden-grow', historyKey: 'world4-picture-words', candidates, count: 6, getId: pictureRoundId,
  });
  const [rounds] = useState(() => session.items.map((item, index) => {
    const vowel = item.word[1];
    const others = shuffleSeeded(VOWELS.filter((letter) => letter !== vowel && taught.includes(letter)), `${session.seed}:vowels:${index}`).slice(0, 2);
    return { word: item.word, vowel, choices: shuffleSeeded([vowel, ...others], `${session.seed}:seeds:${index}`) };
  }));
  const [over, setOver] = useState(false);

  const flow = useGameFlow({
    worldId, gameId: 'garden-grow', total: rounds.length, coins: 10,
    // First sound, a gap, last sound: she hears that the middle is missing.
    prompt: (round) => [
      { say: rounds[round].word }, { pause: 450 },
      { phoneme: rounds[round].word[0] }, { pause: 700 }, { phoneme: rounds[round].word[2] },
    ],
  });
  const { word, vowel, choices } = rounds[flow.round];
  const planted = flow.won ? flow.round + 1 : flow.round;

  const plant = (letter: string, element: Element | null) => {
    if (letter === vowel) {
      masterWord(word);
      flow.win({ skill: [vowel, word], at: document.querySelector('[data-bloom]') ?? element, say: async () => { await speakPhoneme(vowel); await speakWord(word); } });
    } else {
      flow.miss({ key: letter, skill: vowel, say: async () => { await speakPhoneme(letter); await speakWord(word); } });
    }
  };

  const bed = useMemo(() => rounds.map((_, index) => index), [rounds]);

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.word)} onBack={onComplete}>
      <Scene className="!justify-end">
        <ElenisTurn mood={flow.mood} size="clamp(130px, 38vw, 220px)">
          <button type="button" aria-label={`Hear ${word}`} onClick={() => { flow.cancel(); void speakWord(word); }} className="grid h-[clamp(108px,31vw,170px)] w-[clamp(108px,31vw,170px)] place-items-center">
            <WordCard word={word} size="fill" />
          </button>
        </ElenisTurn>
        <div className="relative mb-4 w-full max-w-md">
          {/* One flower for each word already grown. */}
          <div aria-hidden="true" className="flex justify-around px-3">
            {bed.map((index) => (
              <span key={index} className="flex h-16 w-10 flex-col items-center justify-end">
                {index < planted && (
                  <motion.span
                    data-bloom={index === planted - 1 ? '' : undefined}
                    initial={{ scaleY: 0, scaleX: 0.4 }}
                    animate={{ scaleY: 1, scaleX: 1 }}
                    transition={{ type: 'spring', stiffness: 190, damping: 11 }}
                    style={{ transformOrigin: '50% 100%' }}
                    className="flex flex-col items-center"
                  >
                    <Bloom color={BLOOMS[index % BLOOMS.length]} className="h-11 w-11" />
                    <span className="-mt-1 h-6 w-1.5 rounded-full bg-[#3F9B4F]" />
                  </motion.span>
                )}
              </span>
            ))}
          </div>
          <RoundEntrance id={flow.round} className="flex items-center justify-center gap-3 rounded-[1.8rem] border-t-[10px] border-[#5DB45B] bg-[#8A5330] px-4 pb-5 pt-4 shadow-[0_10px_18px_rgba(0,0,0,0.3)]">
            {word.split('').map((letter, index) => {
              const middle = index === 1;
              const empty = middle && !flow.won;
              return (
                <span
                  key={index}
                  data-drop={empty ? 'middle' : undefined}
                  className={`grid aspect-[5/6] w-[clamp(70px,21vw,104px)] place-items-center rounded-[1.3rem] font-display text-[clamp(2.9rem,14vw,4.6rem)] font-bold leading-none text-[var(--ink)] ${empty ? `border-4 border-dashed border-[#FFE9B8] ${over ? 'scale-110 bg-[#FFE9B8]/60' : 'bg-[#6B3D21]'}` : 'bg-[#FFF6E4] shadow-[0_6px_0_#D9BE92]'}`}
                >
                  {!empty && (middle
                    ? <motion.span initial={{ scale: 0.2, y: 24 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 12 }} className="text-[var(--accent)]">{letter}</motion.span>
                    : letter)}
                </span>
              );
            })}
          </RoundEntrance>
        </div>
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="mx-auto grid max-w-md grid-cols-3 gap-5">
          {choices.map((letter) => (
            <Draggable
              key={letter}
              label={letter}
              disabled={flow.won}
              state={tileState(flow, letter, letter === vowel)}
              className="aspect-square w-full !rounded-[46%_46%_50%_50%]"
              onHover={(zone) => setOver(zone === 'middle')}
              onTap={(element) => plant(letter, element)}
              onDrop={(zone, element) => { if (zone === 'middle') plant(letter, element); }}
            >
              <span className="font-display text-[clamp(2.8rem,13vw,4.4rem)] font-bold leading-none">{letter}</span>
            </Draggable>
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
