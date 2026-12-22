'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { Choices, PictureTile, RoundEntrance, Tray } from '@/components/game/kit/parts';
import { Boat, Sea } from '@/components/game/kit/scenery';
import SlideWord from '@/components/game/kit/SlideWord';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { useWordRounds } from '@/components/game/kit/useWordRounds';
import GameShell from '@/components/ui/GameShell';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';

interface Props { worldId: number; onComplete: () => void }

/** Read the sail, choose the island, and the boat sails to it. */
export default function SailboatRace({ worldId, onComplete }: Props) {
  const { rounds, words } = useWordRounds({ gameId: 'sailboat-race', activity: 'blend-to-picture', count: 5 });
  const [sail, setSail] = useState<number | null>(null);
  const masterWord = useGameStore((state) => state.masterWord);
  const flow = useGameFlow({
    worldId, gameId: 'sailboat-race', total: rounds.length, coins: 10,
    prompt: [{ say: 'Read the word! Sail to the right island!' }],
  });
  const { entry, choices } = rounds[flow.round];

  useEffect(() => setSail(null), [flow.round]);

  return (
    <GameShell {...flow.shell} words={words} onBack={onComplete}>
      <section className="relative min-h-[330px] flex-1 overflow-hidden">
        <Sea level={128} />
        <RoundEntrance id={flow.round} className="absolute inset-x-0 bottom-[34px]">
          <motion.div
            animate={sail === null ? { x: '0%', y: 0, scale: 1, rotate: 0 } : { x: `${(sail - 1) * 30}%`, y: 46, scale: 0.74, rotate: (sail - 1) * 5 }}
            transition={{ duration: 0.95, ease: [0.4, 0, 0.3, 1] }}
            className="mx-auto w-[min(82vw,430px)]"
          >
            <div className="bob relative">
              <div className="-mb-5 ml-[4%]"><EleniCharacter costume="sailor" pose={flow.mood} size="clamp(104px, 29vw, 150px)" shadow={false} /></div>
              <Boat><SlideWord units={entry.units} disabled={flow.won} showHint={flow.round === 0} /></Boat>
            </div>
          </motion.div>
        </RoundEntrance>
        <Sea level={56} front="#0F7FB4" back="#2CB0DC" />
      </section>

      <Tray>
        <RoundEntrance id={flow.round}>
          <Choices count={choices.length}>
            {choices.map((choice, index) => (
              <div key={choice.id} className="relative pb-2">
                <span aria-hidden="true" className="absolute inset-x-[-5%] bottom-0 h-[38%] rounded-[50%] bg-[#F4D58D] shadow-[0_6px_0_#CFA653]" />
                <PictureTile
                  word={choice.text}
                  className="!rounded-full"
                  state={tileState(flow, choice.id, choice.id === entry.id)}
                  disabled={flow.won}
                  onClick={(event) => {
                    if (choice.id === entry.id) {
                      masterWord(entry.text);
                      setSail(index);
                      flow.win({ skill: entry.text, at: event.currentTarget, say: () => speakWord(entry.text) });
                    } else {
                      flow.miss({ key: choice.id, skill: entry.text, say: () => speakWord(choice.text) });
                    }
                  }}
                />
              </div>
            ))}
          </Choices>
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
