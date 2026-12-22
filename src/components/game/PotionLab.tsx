'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { burstAt } from '@/components/fx/fx';
import { Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { buildTiles } from '@/components/game/kit/useWordRounds';
import WordBuilder from '@/components/game/kit/WordBuilder';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { hasChildIdentifiablePicture } from '@/content/pictureQuality';
import { isWordDecodable } from '@/content/progression';
import { getWordChains, type ResolvedWordChain } from '@/content/registry';
import type { GraphemeUnit } from '@/content/types';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const chainId = (chain: ResolvedWordChain) => chain.id;
const BREWS = ['#5BD17A', '#F27AC0', '#58B7F2', '#F5B942', '#A78BFA'];
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface Props { worldId: number; onComplete: () => void }

/** Brew a word from loose letters, then change one letter to brew another. */
export default function PotionLab({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taughtPhonemes = useGameStore((state) => state.taughtPhonemes);
  const masterWord = useGameStore((state) => state.masterWord);
  const taughtPhonemeSet = useMemo(() => new Set(taughtPhonemes), [taughtPhonemes]);
  const chainPool = useMemo(() => getWordChains(packs).filter((chain) =>
    isWordDecodable(chain.from, taughtPhonemeSet) &&
    isWordDecodable(chain.to, taughtPhonemeSet) &&
    chain.distractorUnits.every((unit) => taughtPhonemeSet.has(unit.phonemeId)) &&
    hasChildIdentifiablePicture(chain.from.text) &&
    hasChildIdentifiablePicture(chain.to.text),
  ), [packs, taughtPhonemeSet]);
  const session = useContentSession({ gameId: 'potion-lab', candidates: chainPool, count: 5, getId: chainId });
  const rounds = useMemo(() => {
    const letters = new Map<string, GraphemeUnit>();
    chainPool.forEach((chain) => [...chain.from.units, ...chain.to.units].forEach((unit) => letters.set(unit.text, unit)));
    return session.items.map((chain) => ({
      chain,
      build: buildTiles(chain.from.units, [...letters.values()], `${session.seed}:${chain.id}`),
      swap: shuffleSeeded([chain.to.units[chain.changedUnitIndex], ...chain.distractorUnits], `${session.seed}:${chain.id}:swap`)
        .map((unit, index) => ({ id: `swap-${index}-${unit.text}`, unit })),
    }));
  // The pool may change while playing; the session's rounds must not.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);
  const [swapping, setSwapping] = useState(false);

  const flow = useGameFlow({
    worldId, gameId: 'potion-lab', total: rounds.length, coins: 12, promptKey: swapping ? 'swap' : 'build',
    prompt: (round) => (swapping
      ? [{ say: rounds[round].chain.to.text }]
      : round === 0 ? [{ clip: 'potion-lab-intro' }] : [{ say: 'What word is this?' }]),
  });
  const { chain, build, swap } = rounds[flow.round];
  const target = swapping ? chain.to : chain.from;
  const brew = BREWS[flow.round % BREWS.length];

  useEffect(() => setSwapping(false), [flow.round]);

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.chain.to.text)} onBack={onComplete}>
      <WordBuilder
        key={`${chain.id}-${swapping}`}
        units={target.units}
        tiles={swapping ? swap : build}
        prefilled={swapping ? target.units.map((_, index) => index).filter((index) => index !== chain.changedUnitIndex) : []}
        disabled={flow.won}
        onPlace={(unit, slot, finished) => {
          if (!finished) { flow.step({ skill: unit.phonemeId, at: slot }); return; }
          masterWord(target.text);
          if (swapping) {
            flow.win({ skill: [unit.phonemeId, target.text], at: slot, say: async () => { await pause(260); await speakWord(target.text); } });
            return;
          }
          flow.step({ skill: unit.phonemeId, at: slot });
          burstAt(slot, 'smoke', 22);
          void pause(420).then(() => speakWord(target.text));
          // The next step opens on a timer, so a missing sound can never strand her.
          setTimeout(() => setSwapping(true), 1500);
        }}
        onWrong={(needed) => flow.miss({ key: 'tile', skill: needed.phonemeId })}
      >
        {(slots, bank) => (
          <>
            <Scene className="!justify-end">
              <div className="mb-3 mt-auto flex w-full items-end justify-center gap-3">
                <EleniCharacter pose={flow.mood} size="clamp(118px, 34vw, 200px)" />
                <motion.div
                  key={target.text}
                  initial={{ scale: 0.4, rotate: swapping ? 180 : -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 16 }}
                  data-testid="potion-target-picture"
                  className="bubble bubble-left mb-6 grid h-[clamp(118px,34vw,176px)] w-[clamp(118px,34vw,176px)] place-items-center p-3"
                >
                  <WordCard word={target.text} size="fill" />
                </motion.div>
              </div>
              <div className="relative w-full max-w-md px-2 pb-5 pt-7">
                <svg viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full drop-shadow-[0_12px_14px_rgba(0,0,0,0.4)]">
                  <path d="M26 44 H374 C404 110 366 184 296 188 H104 C34 184 -4 110 26 44Z" fill="#34364F" />
                  <path d="M42 60 C22 110 44 166 96 176" fill="none" stroke="#5C5F85" strokeWidth="9" strokeLinecap="round" />
                  <ellipse cx="200" cy="40" rx="188" ry="30" fill="#22233A" />
                  <ellipse cx="200" cy="38" rx="170" ry="21" fill={brew} />
                  <ellipse cx="136" cy="33" rx="26" ry="6" fill="#fff" opacity="0.4" />
                </svg>
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-6">
                  {[12, 38, 61, 84].map((left, index) => (
                    <span key={left} className="brew-bubble" style={{ left: `${left}%`, background: brew, animationDelay: `${index * 0.55}s` }} />
                  ))}
                </div>
                <div className="relative pt-5">{slots}</div>
              </div>
            </Scene>
            <Tray>{bank}</Tray>
          </>
        )}
      </WordBuilder>
      <span className="sr-only" aria-live="polite">{swapping ? 'Change one letter to make the new word' : ''}</span>
    </GameShell>
  );
}
