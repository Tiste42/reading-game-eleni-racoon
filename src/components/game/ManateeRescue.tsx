'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { RoundEntrance, Tray } from '@/components/game/kit/parts';
import SentenceReader, { ReadItButton } from '@/components/game/kit/SentenceReader';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { MANATEE_COMPREHENSION_ROUNDS } from '@/content/connectedText';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useContentSession } from '@/lib/useContentSession';

const manateeRoundId = (candidate: (typeof MANATEE_COMPREHENSION_ROUNDS)[number]) => `${candidate.sentence}:${candidate.question}`;
const SPOTS = ['left-[4%] top-[8%]', 'left-[37%] top-[0%]', 'right-[4%] top-[8%]'];

interface Props { worldId: number; onComplete: () => void }

/** Underwater rescue: the clue says what is in the way. Tap it to lift it out. */
export default function ManateeRescue({ worldId, onComplete }: Props) {
  const session = useContentSession({ gameId: 'manatee-rescue', candidates: MANATEE_COMPREHENSION_ROUNDS, count: 5, getId: manateeRoundId });
  const rounds = useMemo(() => session.items.map((item, index) => ({
    ...item, choices: shuffleSeeded(item.options, `${session.seed}:floating:${index}`),
  })), [session]);
  const [asked, setAsked] = useState(-1);
  const [readThrough, setReadThrough] = useState(-1);
  const flow = useGameFlow({
    worldId, gameId: 'manatee-rescue', total: rounds.length, coins: 12, promptKey: asked,
    prompt: (round) => [{ say: asked === round ? rounds[round].question : 'Read the clue!' }],
  });
  const current = rounds[flow.round];
  const open = asked === flow.round;

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.correct)} onBack={onComplete}>
      <section className="relative mx-auto mt-3 flex w-full max-w-3xl flex-1 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 top-6 bg-[linear-gradient(180deg,rgba(72,205,214,0.78),rgba(9,84,122,0.94))]" />
        <svg aria-hidden="true" viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-8 w-full"><path className="sea" d="M0 30 V16 Q25 4 50 16 T100 16 T150 16 T200 16 T250 16 T300 16 T350 16 T400 16 V30Z" fill="rgba(72,205,214,0.78)" /></svg>
        <svg aria-hidden="true" viewBox="0 0 400 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-20 w-full">
          <path d="M0 90 V52 Q90 26 190 50 T400 40 V90Z" fill="#E8CB8C" />
          <path d="M34 60 Q24 30 38 6 M50 62 Q60 34 48 12 M352 54 Q342 26 356 2 M368 56 Q380 30 366 8" stroke="#2C9C77" strokeWidth="9" fill="none" strokeLinecap="round" />
        </svg>
        <motion.img
          src="/images/art/companions/companion-manatee.webp"
          alt=""
          draggable={false}
          animate={flow.won ? { y: [0, -46, -10], rotate: [0, -10, 6, 0], scale: [1, 1.1, 1] } : flow.mood === 'oops' ? { rotate: [0, -5, 5, 0], y: 0 } : { y: [0, -9, 0], rotate: 0 }}
          transition={flow.won ? { duration: 1.1 } : flow.mood === 'oops' ? { duration: 0.4 } : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-[7%] left-1/2 -ml-[min(36vw,10.5rem)] w-[min(72vw,21rem)] select-none drop-shadow-[0_14px_14px_rgba(0,30,50,0.4)]"
        />
        <RoundEntrance id={`${flow.round}-${open}`} className="absolute inset-x-0 top-[8%] h-[48%]">
          {open && current.choices.map((option, index) => {
            const state = tileState(flow, option, option === current.correct);
            return (
              <button
                key={option}
                type="button"
                aria-label={option}
                data-state={state}
                disabled={flow.won}
                onClick={(event) => {
                  if (option === current.correct) flow.win({ skill: 'sentences', at: event.currentTarget, say: () => speakWord(option) });
                  else flow.miss({ key: option, skill: 'sentences', say: () => speak(current.question) });
                }}
                className={`absolute ${SPOTS[index]} grid aspect-square w-[27%] max-w-[10rem] place-items-center rounded-full border-4 border-white/70 bg-[radial-gradient(circle_at_32%_26%,rgba(255,255,255,0.95),rgba(214,246,255,0.62)_60%)] p-[4.5%] shadow-[0_8px_18px_rgba(0,40,70,0.35)] ${state === 'wrong' ? 'shake' : ''} ${state === 'quiet' ? 'opacity-40' : ''}`}
              >
                <motion.span animate={state === 'right' ? { y: -230, scale: 0.7, opacity: 0 } : { y: 0 }} transition={{ duration: 0.8, ease: 'easeIn', delay: 0.15 }} className="h-full w-full">
                  <WordCard word={option} size="fill" />
                </motion.span>
              </button>
            );
          })}
        </RoundEntrance>
      </section>
      <Tray className="!pt-5">
        <RoundEntrance id={flow.round} className="rounded-[1.4rem] bg-[#FFFDF3] px-2 py-4 shadow-[0_7px_0_#C9BE93]">
          <SentenceReader sentence={current.sentence} size="md" onReadThrough={() => setReadThrough(flow.round)} />
        </RoundEntrance>
        <div className="mt-5 h-[5.2rem]">
          {!open && <ReadItButton ready={readThrough === flow.round} onClick={() => setAsked(flow.round)} />}
        </div>
      </Tray>
    </GameShell>
  );
}
