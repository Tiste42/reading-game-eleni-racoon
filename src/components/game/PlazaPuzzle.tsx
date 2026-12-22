'use client';

import { motion } from 'framer-motion';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { RoundEntrance, Scene, Tray, WordTile } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { useWordRounds } from '@/components/game/kit/useWordRounds';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';

interface Props { worldId: number; onComplete: () => void }

const TILE_ART = ['#1C7FB8', '#F2A33A', '#D8472F', '#2A9D8F', '#E9C046', '#8B4FA3'];

/** Read three words, find the one for the picture, uncover the mystery mosaic. */
export default function PlazaPuzzle({ worldId, onComplete }: Props) {
  const { rounds, words } = useWordRounds({ gameId: 'plaza-puzzle', activity: 'picture-to-build', count: 6 });
  const masterWord = useGameStore((state) => state.masterWord);
  const flow = useGameFlow({
    worldId, gameId: 'plaza-puzzle', total: rounds.length, coins: 10,
    prompt: [{ say: 'Which word matches the picture? Read the words!' }],
  });
  const { entry, choices } = rounds[flow.round];
  const uncovered = flow.won ? flow.round + 1 : flow.round;

  return (
    <GameShell {...flow.shell} words={words} onBack={onComplete}>
      <Scene className="gap-4 !pt-3">
        <div data-testid="plaza-mosaic" className="relative aspect-[3/2] w-[min(58vw,20rem,40vh)] overflow-hidden rounded-[1.2rem] border-[6px] border-[#FFF1D0] bg-[#FFF1D0] shadow-[0_8px_0_#D3A867,0_16px_26px_rgba(0,0,0,0.3)]">
          <img src="/images/art/backgrounds/bg-spain.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <img src="/images/art/companions/companion-dolphin.webp" alt="" className="absolute bottom-0 left-[18%] h-[92%] object-contain" />
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-2">
            {rounds.map((_, index) => (
              <motion.span
                key={index}
                aria-hidden="true"
                initial={false}
                animate={index < uncovered ? { rotateY: 180, scale: 0.4, opacity: 0 } : { rotateY: 0, scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, ease: 'easeIn', delay: index < uncovered ? 0.25 : 0 }}
                className="grid min-h-0 place-items-center border-2 border-[#FFF1D0]"
                style={{ background: TILE_ART[index % TILE_ART.length] }}
              >
                <svg viewBox="0 0 40 40" className="h-[74%] w-[74%]">
                  <path d="M20 3 25 15l12 5-12 5-5 12-5-12L3 20l12-5Z" fill="#FFF1D0" opacity="0.85" />
                  <circle cx="20" cy="20" r="5" fill={TILE_ART[(index + 2) % TILE_ART.length]} />
                </svg>
              </motion.span>
            ))}
          </div>
        </div>
        <RoundEntrance id={flow.round} className="mt-auto flex w-full items-end justify-center gap-3">
          <EleniCharacter pose={flow.mood} size="clamp(104px, 30vw, 180px)" className="-mb-2" />
          <div data-testid="plaza-target-picture" className="bubble bubble-left mb-5 grid h-[clamp(120px,36vw,180px)] w-[clamp(120px,36vw,180px)] place-items-center p-3">
            <WordCard word={entry.text} size="fill" />
          </div>
        </RoundEntrance>
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-3">
          {choices.map((choice) => (
            <WordTile
              key={choice.id}
              word={choice.text}
              state={tileState(flow, choice.id, choice.id === entry.id)}
              disabled={flow.won}
              onClick={(event) => {
                if (choice.id === entry.id) {
                  masterWord(entry.text);
                  flow.win({ skill: entry.text, at: event.currentTarget, say: () => speakWord(entry.text) });
                } else {
                  // Hear the word she chose; the picture shows it does not fit.
                  flow.miss({ key: choice.id, skill: entry.text, say: () => speakWord(choice.text) });
                }
              }}
            />
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
