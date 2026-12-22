'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { ElenisTurn, Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { CheckIcon, UndoIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { getSyllableWords } from '@/content/registry';
import { selectSyllableWords } from '@/content/syllableRounds';
import type { SyllableWord } from '@/content/types';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const syllableId = (entry: SyllableWord) => entry.id;
const MAX_CLAPS = 6;
const BEADS = ['#F0387B', '#FFC22E', '#22B8C0', '#8B5CF6', '#FF8A1F', '#7ED957'];

interface Props { worldId: number; onComplete: () => void }

/** Say the word, drum one beat for each part, then check. */
export default function SyllableClap({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const session = useContentSession({ gameId: 'syllable-clap', candidates: getSyllableWords(packs), count: 6, getId: syllableId, selectItems: selectSyllableWords });
  const [claps, setClaps] = useState(0);
  const flow = useGameFlow({
    worldId, gameId: 'syllable-clap', total: session.items.length, coins: 6,
    prompt: (round) => [
      ...(round === 0 ? [{ say: 'How many beats does this word have? Clap for each beat!' }] : []),
      { options: [session.items[round].word] },
    ],
  });
  const current = session.items[flow.round];

  useEffect(() => setClaps(0), [flow.round]);

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!justify-end">
        {/* One paper lantern lights up for every beat she drums. */}
        <div className="mb-auto mt-6 flex h-16 items-start justify-center gap-2" aria-label={`${claps} beats`}>
          <AnimatePresence>
            {Array.from({ length: claps }, (_, index) => (
              <motion.span
                key={index}
                initial={{ y: -40, scale: 0.3 }}
                animate={flow.won ? { y: [0, -16, 0], scale: 1 } : { y: 0, scale: 1 }}
                exit={{ y: 40, opacity: 0 }}
                transition={flow.won ? { delay: index * 0.22, duration: 0.35 } : { type: 'spring', stiffness: 460, damping: 15 }}
                className="h-14 w-11 rounded-[45%] border-y-[5px] border-[#5A1647]"
                style={{ background: BEADS[index], boxShadow: `0 0 26px ${BEADS[index]}, inset 0 -8px 12px rgba(0,0,0,0.16)` }}
              />
            ))}
          </AnimatePresence>
        </div>
        <ElenisTurn mood={flow.mood} size="clamp(150px, 43vw, 250px)">
          <button type="button" aria-label="Hear the word" onClick={() => speakWord(current.word)} className="grid h-[clamp(120px,35vw,190px)] w-[clamp(120px,35vw,190px)] place-items-center">
            <motion.span key={current.word} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 14 }} className="grid h-full w-full place-items-center">
              <WordCard word={current.word} size="fill" />
            </motion.span>
          </button>
        </ElenisTurn>
      </Scene>

      <Tray>
        <div className="flex items-center justify-center gap-4">
          <button type="button" aria-label="Start over" disabled={claps === 0 || flow.won} onClick={() => setClaps(0)} className="chunky chunky-plain h-[4.2rem] w-[4.2rem] shrink-0">
            <UndoIcon size={34} />
          </button>
          <motion.button
            type="button"
            aria-label="Clap"
            disabled={flow.won}
            whileTap={{ scale: 0.9 }}
            onClick={() => { if (!flow.won) setClaps((value) => Math.min(value + 1, MAX_CLAPS)); }}
            className="relative h-[clamp(130px,38vw,176px)] w-[clamp(130px,38vw,176px)] shrink-0"
          >
            <svg viewBox="0 0 160 160" className="h-full w-full drop-shadow-[0_10px_10px_rgba(0,0,0,0.35)]" aria-hidden="true">
              <path d="M12 62 V108 C12 138 148 138 148 108 V62Z" fill="#D92C62" />
              <path d="M12 70 L36 124 L58 76 L80 132 L102 76 L124 124 L148 70" fill="none" stroke="#FFC22E" strokeWidth="6" strokeLinejoin="round" />
              <ellipse cx="80" cy="60" rx="70" ry="38" fill="#8C2A17" />
              <ellipse cx="80" cy="55" rx="68" ry="36" fill="#FFF3DC" />
              <ellipse cx="80" cy="55" rx="42" ry="21" fill="none" stroke="#F3C98B" strokeWidth="5" />
              <ellipse cx="80" cy="55" rx="18" ry="9" fill="#F3C98B" />
            </svg>
            <AnimatePresence>
              {claps > 0 && (
                <motion.span key={claps} aria-hidden="true" initial={{ scale: 0.5, opacity: 0.9 }} animate={{ scale: 1.25, opacity: 0 }} transition={{ duration: 0.45 }} className="absolute inset-0 rounded-full border-[7px] border-[var(--glow)]" />
              )}
            </AnimatePresence>
          </motion.button>
          <button
            type="button"
            aria-label="Check answer"
            disabled={claps === 0 || flow.won}
            onClick={(event) => {
              if (claps === current.syllables) {
                flow.win({ skill: 'syllables', at: event.currentTarget, say: () => speakWord(current.word) });
              } else {
                // The whole word again. Splitting it would hand her the count.
                flow.miss({ key: 'check', skill: 'syllables', say: () => speakWord(current.word) });
                setClaps(0);
              }
            }}
            className="chunky chunky-yes h-[4.2rem] w-[4.2rem] shrink-0"
          >
            <CheckIcon size={38} />
          </button>
        </div>
      </Tray>
    </GameShell>
  );
}
