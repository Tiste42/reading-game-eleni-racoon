'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { ElenisTurn, RoundEntrance, Scene, SoundButton, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { canShareSoundChoices } from '@/content/phonemeConflicts';
import { getLetterExamples } from '@/content/registry';
import type { LetterExample } from '@/content/types';
import { selectLearningTargets } from '@/lib/learningChallenge';
import { buildChoiceSet, getBalancedAnswerIndex } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const exampleId = (example: LetterExample) => example.letter;
const PETALS = ['#F472B6', '#A78BFA', '#FBBF24'];

interface Props { worldId: number; onComplete: () => void }

/** Hear a sound, find the letter that makes it. The right flower blooms. */
export default function LetterIntro({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const soundStats = useGameStore((state) => state.soundStats);
  const examples = useMemo(() => getLetterExamples(packs), [packs]);
  const session = useContentSession({
    gameId: 'letter-intro', candidates: examples, count: 6, getId: exampleId,
    selectItems: (items, options) => selectLearningTargets(items, {
      ...options,
      isNew: (example) => !taught.includes(example.phonemeId),
      needsPractice: (example) => {
        const stat = soundStats[example.phonemeId];
        return !!stat && stat.correct + stat.wrong >= 3 && stat.correct / (stat.correct + stat.wrong) < 0.7;
      },
    }),
  });
  const rounds = session.items;
  const [choicesByRound] = useState(() => rounds.map((current, index) => buildChoiceSet(current, examples, {
    count: 3,
    seed: `${session.seed}:${current.letter}:choices`,
    answerIndex: getBalancedAnswerIndex(index, 3, session.seed),
    getId: exampleId,
    canUseDistractor: (answer, distractor) => canShareSoundChoices(answer.phonemeId, distractor.phonemeId),
  })));
  const masterPhoneme = useGameStore((state) => state.masterPhoneme);
  const teachPhoneme = useGameStore((state) => state.teachPhoneme);

  const flow = useGameFlow({
    worldId, gameId: 'letter-intro', total: rounds.length, coins: 8,
    prompt: (round) => [{ say: 'What letter makes this sound?' }, { pause: 150 }, { phoneme: rounds[round].phonemeId }],
  });
  const current = rounds[flow.round];

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!justify-end">
        <div className="mb-auto mt-7 h-[clamp(110px,30vw,170px)]">
          <AnimatePresence>
            {flow.won && (
              <motion.div initial={{ scale: 0, y: 160 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 14 }} className="bubble h-full p-3">
                <WordCard word={current.word} size="fill" className="!w-auto aspect-square" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <ElenisTurn mood={flow.mood} size="clamp(150px, 42vw, 240px)">
          <SoundButton label="Hear the sound" onClick={() => { flow.cancel(); void speakPhoneme(current.phonemeId); }} className="h-24 w-24" invite={!flow.won} />
        </ElenisTurn>
      </Scene>
      <Tray className="!pb-4 !pt-5">
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-2">
          {choicesByRound[flow.round].map((choice, index) => {
            const isAnswer = choice.letter === current.letter;
            const state = tileState(flow, choice.letter, isAnswer);
            return (
              <div key={choice.letter} className="relative flex flex-col items-center">
                <motion.svg
                  viewBox="0 0 120 120"
                  aria-hidden="true"
                  className="absolute top-0 w-full max-w-[11.5rem]"
                  animate={{ rotate: state === 'right' ? 180 : 0, scale: state === 'right' ? 1.12 : 1, opacity: state === 'quiet' ? 0.35 : 1 }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                >
                  {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="60" cy="24" rx="17" ry="24" fill={PETALS[index]} transform={`rotate(${i * 45} 60 60)`} />)}
                </motion.svg>
                <button
                  type="button"
                  aria-label={choice.letter}
                  data-state={state}
                  disabled={flow.won}
                  onClick={(event) => {
                    if (isAnswer) {
                      teachPhoneme(current.phonemeId);
                      masterPhoneme(current.phonemeId);
                      flow.win({ skill: current.phonemeId, at: event.currentTarget, say: async () => { await speakPhoneme(current.phonemeId); await speakWord(current.word); } });
                    } else {
                      // Her letter's own sound, then the one she is looking for.
                      flow.miss({ key: choice.letter, skill: current.phonemeId, say: async () => {
                        await speakPhoneme(choice.phonemeId);
                        await new Promise((resolve) => setTimeout(resolve, 350));
                        await speakPhoneme(current.phonemeId);
                      } });
                    }
                  }}
                  className="tile mt-[20%] aspect-square w-[60%] max-w-[6.9rem] !rounded-full !shadow-[0_5px_0_var(--tile-edge)]"
                >
                  <span className="font-display text-[clamp(2.6rem,12vw,4.2rem)] font-bold leading-none">{choice.letter}</span>
                </button>
                <span aria-hidden="true" className="mt-[16%] h-10 w-2.5 rounded-b-full bg-[#4FAE5B]" />
              </div>
            );
          })}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
