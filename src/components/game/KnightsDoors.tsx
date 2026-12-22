'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { ElenisTurn, RoundEntrance, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { isWorld4RoundDecodable, WORLD_4_DOOR_ROUNDS } from '@/content/world4Content';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const doorRoundId = (candidate: (typeof WORLD_4_DOOR_ROUNDS)[number]) => candidate.target;
const WOOD = ['#A9542B', '#2F6F8F', '#7B4A9E'];

interface Props { worldId: number; onComplete: () => void }

/** She hears a word and has to read three doors that look nearly the same. */
export default function KnightsDoors({ worldId, onComplete }: Props) {
  const taught = useGameStore((state) => state.taughtPhonemes);
  const masterWord = useGameStore((state) => state.masterWord);
  const candidates = useMemo(() => {
    const known = new Set(taught);
    return WORLD_4_DOOR_ROUNDS.filter((candidate) => isWorld4RoundDecodable(candidate, known));
  }, [taught]);
  const session = useContentSession({ gameId: 'knights-doors', candidates, count: 6, getId: doorRoundId });
  const rounds = useMemo(() => session.items.map((candidate, index) => ({
    target: candidate.target, doors: shuffleSeeded(candidate.doors, `${session.seed}:doors:${index}`),
  })), [session]);

  const flow = useGameFlow({
    worldId, gameId: 'knights-doors', total: rounds.length, coins: 10,
    prompt: (round) => [{ say: `Find the door that says ${rounds[round].target}!` }],
  });
  const { target, doors } = rounds[flow.round];

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.target)} onBack={onComplete}>
      <section className="relative mx-auto flex w-full max-w-3xl flex-1 items-end px-2 pt-4">
        <RoundEntrance id={flow.round} className="grid w-full grid-cols-3 gap-2">
          {doors.map((word, index) => {
            const open = flow.won && word === target;
            const wrong = flow.wrongKey === word;
            return (
              <button
                key={word}
                type="button"
                aria-label={word}
                disabled={flow.won}
                onClick={(event) => {
                  if (word === target) {
                    masterWord(target);
                    flow.win({ skill: target, at: event.currentTarget, say: () => speakWord(target) });
                  } else {
                    // The word on the door she tried, then the one we want.
                    flow.miss({ key: word, skill: target, say: async () => { await speakWord(word); await speak(`Find the door that says ${target}!`); } });
                  }
                }}
                className={`relative aspect-[10/19] w-full [perspective:700px] ${wrong ? 'shake' : ''} ${flow.won && !open ? 'opacity-55' : ''}`}
              >
                <span className="absolute inset-0 rounded-t-[48%] bg-[#8D8A94] shadow-[inset_0_0_0_4px_#A9A6B0,0_10px_18px_rgba(0,0,0,0.35)]" />
                <span className="absolute inset-x-[9%] bottom-0 top-[6%] grid place-items-center overflow-hidden rounded-t-[46%] bg-[radial-gradient(circle_at_50%_45%,#FFE9A8,#E09A3C_70%)]">
                  {open && (
                    <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.25 }} className="h-auto w-[86%]">
                      <WordCard word={word} size="fill" />
                    </motion.span>
                  )}
                </span>
                <motion.span
                  initial={false}
                  animate={{ rotateY: open ? -104 : 0 }}
                  transition={{ duration: 0.55, ease: 'easeInOut' }}
                  style={{ transformOrigin: '0% 50%', background: `repeating-linear-gradient(90deg, ${WOOD[index]} 0 22px, rgba(0,0,0,0.16) 22px 25px), ${WOOD[index]}` }}
                  className="absolute inset-x-[9%] bottom-0 top-[6%] rounded-t-[46%] shadow-[inset_0_0_0_4px_rgba(0,0,0,0.18)]"
                >
                  <span className="absolute inset-x-0 top-[22%] h-[3.5%] bg-[#3A3846]" />
                  <span className="absolute inset-x-0 bottom-[10%] h-[3.5%] bg-[#3A3846]" />
                  <span className="absolute inset-x-[5%] top-[38%] grid h-[27%] place-items-center rounded-xl border-b-4 border-[#D8C08F] bg-[#FFF6DF]">
                    <span className="font-display text-[clamp(1.95rem,9.4vw,3.8rem)] font-bold leading-none text-[var(--ink)]">{word}</span>
                  </span>
                  <span className="absolute bottom-[19%] right-[12%] h-5 w-5 rounded-full bg-[#F5C542] shadow-[0_3px_0_#B98718]" />
                </motion.span>
              </button>
            );
          })}
        </RoundEntrance>
      </section>
      <Tray className="!pb-0 !pt-3">
        <ElenisTurn mood={flow.mood} size="clamp(140px, 38vw, 220px)">
          <button type="button" aria-label="Hear which door" onClick={flow.replay} className="grid h-20 w-24 place-items-center text-[var(--accent)]"><SpeakerIcon size={62} /></button>
        </ElenisTurn>
      </Tray>
    </GameShell>
  );
}
