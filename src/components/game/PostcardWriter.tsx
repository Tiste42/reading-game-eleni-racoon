'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import Draggable from '@/components/game/kit/Draggable';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { getPostcards } from '@/content/registry';
import type { PostcardRound } from '@/content/types';
import { buildChoiceSet, getBalancedAnswerIndex } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const postcardId = (postcard: PostcardRound) => postcard.id;
const textId = (text: string) => text;

interface Props { worldId: number; onComplete: () => void }

/** Finish the postcard: the photo says what is missing, the words must be read. */
export default function PostcardWriter({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const postcardPool = useMemo(() => getPostcards(packs), [packs]);
  const session = useContentSession({ gameId: 'postcard-writer', candidates: postcardPool, count: 6, getId: postcardId });
  const rounds = useMemo(() => session.items.map((card, index) => ({
    ...card,
    choices: buildChoiceSet(card.correct, card.options, {
      count: card.options.length,
      seed: `${session.seed}:${card.id}:choices`,
      answerIndex: getBalancedAnswerIndex(index, card.options.length, session.seed),
      getId: textId,
    }),
  })), [session]);
  const [over, setOver] = useState(false);
  const flow = useGameFlow({
    worldId, gameId: 'postcard-writer', total: rounds.length, coins: 12,
    prompt: (round) => [{ say: rounds[round].spoken }],
  });
  const current = rounds[flow.round];
  const [before, after] = current.template.split('___');

  const write = (word: string, element: Element | null) => {
    if (word === current.correct) flow.win({ skill: 'sentences', at: document.querySelector('[data-drop="blank"]') ?? element, say: () => speakWord(word) });
    else flow.miss({ key: word, skill: 'sentences', say: async () => { await speakWord(word); await speak(current.spoken); } });
  };

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.correct)} onBack={onComplete}>
      <Scene className="!justify-end">
        <motion.div
          key={flow.round}
          initial={{ x: 380, rotate: 14 }}
          animate={{ x: 0, rotate: -1.5 }}
          transition={{ type: 'spring', stiffness: 170, damping: 19 }}
          className="relative mt-auto w-full max-w-md bg-[#FFFDF6] p-3 shadow-[0_16px_28px_rgba(0,0,0,0.35)]"
        >
          <div aria-hidden="true" className="absolute inset-0 border-[9px] border-transparent [border-image:repeating-linear-gradient(135deg,#E5484D_0_12px,#FFFDF6_12px_22px,#3B82C4_22px_34px,#FFFDF6_34px_44px)_9]" />
          <div className="relative flex gap-3 p-2">
            <div className="grid aspect-square w-[52%] place-items-center rounded-md bg-[linear-gradient(180deg,#A9E4F5_0_60%,#F7DCA0_60%)] p-3 shadow-[inset_0_0_0_5px_#fff,0_3px_8px_rgba(0,0,0,0.25)]">
              <WordCard word={current.correct} size="fill" />
            </div>
            <div className="flex flex-1 flex-col items-end justify-between">
              <motion.span
                initial={false}
                animate={flow.won ? { scale: [2.2, 1], opacity: 1, rotate: 8 } : { scale: 1, opacity: 0.35, rotate: 8 }}
                transition={{ duration: 0.3 }}
                className="block w-[4.6rem] border-4 border-dotted border-[#E5484D] bg-white p-1"
              >
                <img src="/images/art/companions/companion-manatee.webp" alt="" className="h-12 w-full object-contain" />
              </motion.span>
              <span aria-hidden="true" className="mb-3 w-full space-y-3">{[100, 100, 64].map((width, i) => <span key={i} className="block h-1 rounded-full bg-[#CFC6B0]" style={{ width: `${width}%` }} />)}</span>
            </div>
          </div>
          <p className="relative px-2 pb-3 pt-3 text-center font-display text-[clamp(1.8rem,8vw,2.9rem)] font-semibold leading-[1.45] text-[var(--ink)]">
            {before}
            <span
              data-drop={flow.won ? undefined : 'blank'}
              className={`mx-1 inline-grid h-[1.45em] min-w-[3.1em] place-items-center rounded-xl align-middle leading-none transition-transform ${flow.won ? 'text-[var(--accent)]' : `border-4 border-dashed border-[var(--accent)] ${over ? 'scale-110 bg-[var(--glow)]/50' : 'bg-[var(--glow)]/20'}`}`}
            >
              {flow.won ? current.correct : ''}
            </span>
            {after}
          </p>
        </motion.div>
        <EleniCharacter pose={flow.mood} size="clamp(118px, 34vw, 200px)" className="-mb-2 mt-3" />
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-3">
          {current.choices.map((word) => (
            <Draggable
              key={word}
              label={word}
              disabled={flow.won}
              state={tileState(flow, word, word === current.correct)}
              className="min-h-[5.2rem] w-full px-2"
              onHover={(zone) => setOver(zone === 'blank')}
              onTap={(element) => write(word, element)}
              onDrop={(zone, element) => { if (zone === 'blank') write(word, element); }}
            >
              <span className="font-display text-[clamp(2.1rem,9.4vw,3.2rem)] font-bold lowercase leading-none">{word}</span>
            </Draggable>
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
