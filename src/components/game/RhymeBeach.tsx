'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { ElenisTurn, RoundEntrance, Tray } from '@/components/game/kit/parts';
import { rhymePrompt } from '@/components/game/kit/rhymePrompt';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { buildRhymeCandidates } from '@/content/earlyRoundBuilders';
import { getRhymeFamilies } from '@/content/registry';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakClip, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface Props { worldId: number; onComplete: () => void }

const FRINGE = [
  ['#F0387B', '#FFC22E', '#22B8C0'],
  ['#22B8C0', '#F0387B', '#8B5CF6'],
  ['#FF8A1F', '#7ED957', '#F0387B'],
];
const DROP = [26, 58, 26];

/** Piñatas on a rope: burst the one that rhymes with Eleni's picture. */
export default function RhymeBeach({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const candidates = useMemo(() => buildRhymeCandidates(getRhymeFamilies(packs)), [packs]);
  const session = useContentSession({ gameId: 'rhyme-match', candidates, count: 6, getId: (candidate) => candidate.id });
  const rounds = useMemo(() => session.items.map((candidate, index) => ({
    ...candidate,
    choices: shuffleSeeded([candidate.match, ...candidate.distractors], `${session.seed}:choices:${index}`),
  })), [session]);

  const flow = useGameFlow({
    worldId, gameId: 'rhyme-match', total: rounds.length, coins: 5,
    prompt: (round) => [
      ...rhymePrompt(rounds[round].target, rounds[round].choices, round === 0), { pause: 450 }, { options: rounds[round].choices },
    ],
  });
  const current = rounds[flow.round];

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <section className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center overflow-hidden px-3 pt-4">
        <svg aria-hidden="true" viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute left-0 top-0 h-12 w-full">
          <path d="M-5 6 Q 200 74 405 6" fill="none" stroke="#8A4B22" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-3">
          {current.choices.map((word, index) => {
            const isMatch = word === current.match;
            const state = flow.activeOption === index && !flow.won ? 'spoken' : tileState(flow, word, isMatch);
            const [a, b, c] = FRINGE[index];
            return (
              <div key={word} className="flex flex-col items-center" style={{ paddingTop: DROP[index] }}>
                <span aria-hidden="true" className="-mb-2 -mt-[420px] h-[430px] w-1 bg-[#8A4B22]" />
                <button
                  type="button"
                  data-testid="rhyme-choice"
                  data-state={state}
                  disabled={flow.won}
                  onClick={(event) => {
                    if (isMatch) {
                      flow.win({ skill: 'rhyme', at: event.currentTarget, say: async () => { await speakWord(current.target); await speakWord(word); } });
                    } else {
                      // Only the two words she compared. The match stays hers to find.
                      flow.miss({ key: word, skill: 'rhyme', say: async () => { await speakClip('rhyme-hint'); await speakWord(current.target); await speakWord(word); } });
                    }
                  }}
                  className="tile aspect-square w-full max-w-[13rem] !rounded-full p-[13%]"
                  style={{ background: `radial-gradient(circle, #FFFDF4 0 57%, transparent 58%), repeating-conic-gradient(${a} 0 10deg, ${b} 10deg 20deg, ${c} 20deg 30deg)` }}
                >
                  <WordCard word={word} size="fill" />
                </button>
                <span aria-hidden="true" className="-mt-1 flex gap-1.5">
                  {[a, b, c].map((color, i) => (
                    <span key={color} className="w-2 rounded-b-full" style={{ height: i === 1 ? 40 : 28, background: `repeating-linear-gradient(${color} 0 6px, #fff 6px 8px)` }} />
                  ))}
                </span>
              </div>
            );
          })}
        </RoundEntrance>
      </section>

      <Tray className="!pb-0 !pt-3">
        <ElenisTurn mood={flow.mood} size="clamp(150px, 42vw, 230px)">
          <motion.div
            key={current.target}
            initial={{ scale: 0.6, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 15 }}
            data-testid="rhyme-target"
            className="grid h-[clamp(104px,29vw,170px)] w-[clamp(104px,29vw,170px)] place-items-center"
          >
            <WordCard word={current.target} size="fill" />
          </motion.div>
        </ElenisTurn>
      </Tray>
    </GameShell>
  );
}
