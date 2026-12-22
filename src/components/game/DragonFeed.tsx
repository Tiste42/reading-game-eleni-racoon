'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import Draggable from '@/components/game/kit/Draggable';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import SlideWord from '@/components/game/kit/SlideWord';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { letterUnits, pictureRoundId, usePictureWordCandidates } from '@/components/game/kit/usePictureWordRounds';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface Props { worldId: number; onComplete: () => void }

/** The dragon's order is written down. Read it, then feed it the right thing. */
export default function DragonFeed({ worldId, onComplete }: Props) {
  const candidates = usePictureWordCandidates();
  const masterWord = useGameStore((state) => state.masterWord);
  const session = useContentSession({
    gameId: 'dragon-feed', historyKey: 'world4-picture-words', candidates, count: 6, getId: pictureRoundId,
  });
  const rounds = useMemo(() => session.items.map((item, index) => ({
    word: item.word,
    units: letterUnits(item.word),
    choices: shuffleSeeded([item.word, ...item.distractors], `${session.seed}:food:${index}`),
  })), [session]);
  const [hungry, setHungry] = useState(false);

  const flow = useGameFlow({
    worldId, gameId: 'dragon-feed', total: rounds.length, coins: 10,
    prompt: (round) => (round === 0 ? [{ clip: 'dragon-feed-intro' }] : [{ say: 'Read the word! Feed the dragon the right picture!' }]),
  });
  const { word, units, choices } = rounds[flow.round];

  const feed = (pick: string, element: Element | null) => {
    if (pick === word) {
      masterWord(word);
      flow.win({ skill: word, at: document.querySelector('[data-drop="dragon"]') ?? element, say: () => speakWord(word) });
    } else {
      // Name what she offered. The written order still has to be read.
      flow.miss({ key: pick, skill: word, say: () => speakWord(pick) });
    }
  };

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.word)} onBack={onComplete}>
      <Scene className="!justify-end">
        <div data-drop="dragon" className="relative flex w-full flex-1 items-end justify-center">
          <motion.img
            src="/images/art/companions/companion-dragon.webp"
            alt=""
            draggable={false}
            animate={flow.won
              ? { scaleX: [1, 1.12, 0.94, 1], scaleY: [1, 0.9, 1.1, 1], y: [0, 6, -26, 0] }
              : flow.mood === 'oops' ? { rotate: [0, -7, 7, 0] } : { scale: hungry ? 1.1 : 1, rotate: 0, y: 0 }}
            transition={{ duration: flow.won ? 0.85 : 0.4 }}
            style={{ transformOrigin: '50% 100%' }}
            className="h-[min(38vh,20rem)] w-auto max-w-[88%] select-none object-contain drop-shadow-[0_14px_12px_rgba(0,0,0,0.35)]"
          />
          <AnimatePresence>
            {flow.won && (
              <motion.span
                key={word}
                initial={{ y: 170, scale: 1.1, opacity: 1 }}
                animate={{ y: -30, scale: 0.15, opacity: [1, 1, 0] }}
                transition={{ duration: 0.45, ease: 'easeIn' }}
                className="absolute top-1/2"
              >
                <WordCard word={word} size={120} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <RoundEntrance id={flow.round} className="relative -mt-3 mb-4 w-[min(82%,22rem)] rounded-[1.6rem] border-b-[8px] border-[#C9A35F] bg-[#FFF4DA] px-6 pb-3 pt-2 shadow-[0_12px_20px_rgba(0,0,0,0.3)]">
          <SlideWord units={units} size="md" showHint={flow.round === 0} disabled={flow.won} />
        </RoundEntrance>
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-3">
          {choices.map((choice) => (
            <Draggable
              key={choice}
              label={choice}
              disabled={flow.won}
              state={tileState(flow, choice, choice === word)}
              className="aspect-square w-full p-[8%]"
              onHover={(zone) => setHungry(zone === 'dragon')}
              onTap={(element) => feed(choice, element)}
              onDrop={(zone, element) => { if (zone === 'dragon') feed(choice, element); }}
            >
              <WordCard word={choice} size="fill" />
            </Draggable>
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
