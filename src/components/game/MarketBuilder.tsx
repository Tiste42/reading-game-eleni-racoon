'use client';

import { motion } from 'framer-motion';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { useWordRounds } from '@/components/game/kit/useWordRounds';
import WordBuilder from '@/components/game/kit/WordBuilder';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';

interface Props { worldId: number; onComplete: () => void }

/** A market order: she sees the picture, says it to herself, and spells it. */
export default function MarketBuilder({ worldId, onComplete }: Props) {
  const { rounds, words } = useWordRounds({ gameId: 'market-builder', activity: 'picture-to-build', count: 6 });
  const masterWord = useGameStore((state) => state.masterWord);
  const flow = useGameFlow({
    worldId, gameId: 'market-builder', total: rounds.length, coins: 10,
    // The target word is never spoken before she builds it.
    prompt: (round) => (round === 0 ? [{ clip: 'market-builder-intro' }] : [{ say: 'What word is this?' }]),
  });
  const { entry, tiles } = rounds[flow.round];

  return (
    <GameShell {...flow.shell} words={words} onBack={onComplete}>
      <WordBuilder
        key={entry.id}
        units={entry.units}
        tiles={tiles}
        disabled={flow.won}
        onPlace={(unit, slot, finished) => {
          if (!finished) {
            flow.step({ skill: unit.phonemeId, at: slot });
            return;
          }
          masterWord(entry.text);
          flow.win({
            skill: [unit.phonemeId, entry.text],
            at: slot,
            say: async () => {
              // Let the last letter ring before the whole word.
              await new Promise((resolve) => setTimeout(resolve, 260));
              await speakWord(entry.text);
            },
          });
        }}
        onWrong={(needed) => flow.miss({ key: 'tile', skill: needed.phonemeId })}
      >
        {(slots, bank) => (
          <>
            <Scene className="!justify-end">
              <div className="w-full max-w-md">
                {/* Striped awning over the stall */}
                <div aria-hidden="true" className="h-11 w-full rounded-t-[1.6rem]" style={{ background: 'repeating-linear-gradient(90deg,#E5432F 0 34px,#FFF4DE 34px 68px)' }} />
                <div aria-hidden="true" className="flex h-5 w-full">
                  {Array.from({ length: 13 }, (_, i) => <span key={i} className="flex-1 rounded-b-full" style={{ background: i % 2 ? '#FFF4DE' : '#C93522' }} />)}
                </div>
                <div className="mx-3 flex items-end justify-center gap-3 bg-[#FFE9BF]/90 px-3 pt-3">
                  <EleniCharacter pose={flow.mood} size="clamp(104px, 30vw, 160px)" />
                  <motion.div
                    key={entry.id}
                    initial={{ scale: 0.5, rotate: -8 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                    data-testid="market-target-picture"
                    className="bubble bubble-left mb-5 grid h-[clamp(118px,34vw,170px)] w-[clamp(118px,34vw,170px)] place-items-center p-3"
                  >
                    <WordCard word={entry.text} size="fill" />
                  </motion.div>
                </div>
                <div className="rounded-t-2xl bg-[#A65A26] px-3 pb-6 pt-4 shadow-[inset_0_6px_0_#C97A3E]">{slots}</div>
              </div>
            </Scene>
            <Tray>{bank}</Tray>
          </>
        )}
      </WordBuilder>
    </GameShell>
  );
}
