'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { burst } from '@/components/fx/fx';
import { Choices, PictureTile, RoundEntrance, Tray } from '@/components/game/kit/parts';
import { Sea } from '@/components/game/kit/scenery';
import SlideWord from '@/components/game/kit/SlideWord';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { useWordRounds } from '@/components/game/kit/useWordRounds';
import GameShell from '@/components/ui/GameShell';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';

interface Props { worldId: number; onComplete: () => void }

/**
 * Slide to blend. Her finger drives Eleni's surfboard: the ride only goes on
 * while the sounds run together. Then she decides which picture she just read.
 */
export default function SurfSlide({ worldId, onComplete }: Props) {
  const { rounds, words } = useWordRounds({ gameId: 'surf-slide', activity: 'blend-to-picture', count: 6 });
  const [blendedRound, setBlendedRound] = useState(-1);
  const [ride, setRide] = useState(0);
  const masterWord = useGameStore((state) => state.masterWord);
  const flow = useGameFlow({
    worldId, gameId: 'surf-slide', total: rounds.length, coins: 10, promptKey: blendedRound,
    prompt: (round) => {
      if (blendedRound === round) return [{ say: 'What word is this?' }];
      return round < 2 ? [{ clip: 'blend-hint' }] : [{ say: 'Blend the sounds together! What word do the letters make?' }];
    },
  });
  const { entry, choices } = rounds[flow.round];
  const blended = blendedRound === flow.round;
  const riding = ride > 0 && ride < 1;

  useEffect(() => setRide(0), [flow.round]);

  return (
    <GameShell {...flow.shell} words={words} onBack={onComplete}>
      <section className="relative min-h-[210px] flex-1">
        <Sea level={150} />
        <motion.div
          className="absolute bottom-[58px]"
          animate={{ left: `${4 + ride * 54}%`, rotate: riding ? -7 : 0, y: riding ? -16 : 0 }}
          transition={{ type: 'spring', stiffness: 170, damping: 20 }}
        >
          <div className="bob"><EleniCharacter costume="surfer" pose={flow.mood} size="clamp(140px, 40vw, 240px)" shadow={false} /></div>
        </motion.div>
        <Sea level={70} front="#0F7FB4" back="#2CB0DC" />
      </section>

      <Tray className="!pt-4">
        <RoundEntrance id={flow.round}>
          <div className="rounded-[2rem] bg-[var(--tile)] px-5 pb-3 pt-2 shadow-[0_8px_0_var(--tile-edge)]">
            <SlideWord
              units={entry.units}
              disabled={flow.won}
              showHint={!blended}
              onTravel={(progress, active) => {
                setRide(progress);
                if (active && Math.random() < 0.3) {
                  burst({ kind: 'splash', x: window.innerWidth * (0.2 + progress * 0.54), y: window.innerHeight * 0.45, count: 3, power: 0.5 });
                }
              }}
              onBlend={() => setBlendedRound(flow.round)}
            />
          </div>
          {/* The pictures only surface after she has blended, so reading comes first. */}
          <div className="mt-5 min-h-[112px]">
            {blended && (
              <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                <Choices count={choices.length}>
                  {choices.map((choice) => (
                    <PictureTile
                      key={choice.id}
                      word={choice.text}
                      state={tileState(flow, choice.id, choice.id === entry.id)}
                      disabled={flow.won}
                      onClick={(event) => {
                        if (choice.id === entry.id) {
                          masterWord(entry.text);
                          flow.win({ skill: entry.text, at: event.currentTarget, say: () => speakWord(entry.text) });
                        } else {
                          // Say what she picked, so she can compare it with the print.
                          flow.miss({ key: choice.id, skill: entry.text, say: () => speakWord(choice.text) });
                        }
                      }}
                    />
                  ))}
                </Choices>
              </motion.div>
            )}
          </div>
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
