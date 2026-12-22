'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { ElenisTurn, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { buildSoundPictureCandidates } from '@/content/earlyRoundBuilders';
import { getInitialSoundGroups } from '@/content/registry';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface Props { worldId: number; onComplete: () => void }

const BALLOONS = ['#F0387B', '#22B8C0', '#FFB020'];

/** Three balloons: two begin alike. Let the odd one float away. */
export default function OddSoundOut({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const candidates = useMemo(() => buildSoundPictureCandidates(getInitialSoundGroups(packs), 2, 1, 2), [packs]);
  const session = useContentSession({
    gameId: 'odd-one-out', historyKey: 'world1-initial-sounds', candidates, count: 6, getId: (candidate) => candidate.id,
  });
  const rounds = useMemo(() => session.items.map((candidate, index) => ({
    odd: candidate.distractorWords[0],
    sound: candidate.targetLetter,
    words: shuffleSeeded([...candidate.targetWords, candidate.distractorWords[0]], `${session.seed}:items:${index}`),
  })), [session]);

  const flow = useGameFlow({
    worldId, gameId: 'odd-one-out', total: rounds.length, coins: 8,
    prompt: (round) => [
      ...(round === 0 ? [{ say: 'Listen first... then tap the one that is different!' }, { pause: 200 }] : []),
      { options: rounds[round].words }, { pause: 250 },
      { say: 'Which one does not start with this sound?' }, { pause: 100 }, { phoneme: rounds[round].sound },
    ],
  });
  const current = rounds[flow.round];

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!px-2">
        <RoundEntrance id={flow.round} className="grid w-full max-w-xl grid-cols-3 gap-1">
          {current.words.map((word, index) => {
            const isOdd = word === current.odd;
            const spoken = flow.activeOption === index && !flow.won;
            return (
              <motion.div
                key={word}
                animate={flow.won && isOdd ? { y: '-130%', x: index === 0 ? -30 : index === 2 ? 30 : 0, rotate: 8 } : { y: 0, x: 0, rotate: 0 }}
                transition={flow.won && isOdd ? { duration: 1.5, ease: [0.5, 0, 0.8, 0.5] } : { duration: 0 }}
                className="flex flex-col items-center"
                style={{ marginTop: index === 1 ? 0 : 34 }}
              >
                <button
                  type="button"
                  aria-label={word}
                  data-state={flow.wrongKey === word ? 'wrong' : 'idle'}
                  disabled={flow.won}
                  onClick={(event) => {
                    if (isOdd) flow.win({ skill: current.sound, at: event.currentTarget, say: () => speakWord(word) });
                    else flow.miss({ key: word, skill: current.sound, say: async () => { await speakWord(word); await speakPhoneme(current.sound); } });
                  }}
                  className="tile balloon aspect-[5/6] w-full max-w-[11rem] flex-col !rounded-[50%_50%_48%_48%] p-[13%] pb-[20%]"
                  style={{ background: BALLOONS[index], ['--tile-edge' as string]: 'rgba(0,0,0,0.18)', outline: spoken ? '6px solid var(--glow)' : undefined }}
                >
                  <span className="grid aspect-square w-full place-items-center rounded-full bg-white/95 p-[10%]"><WordCard word={word} size="fill" /></span>
                </button>
                <svg aria-hidden="true" viewBox="0 0 30 110" className="mt-1 h-24 w-7">
                  <path d="M9 9 L15 0 L21 9Z" fill={BALLOONS[index]} />
                  <path d="M15 9 C 4 40, 26 60, 14 108" fill="none" stroke="#fff" strokeWidth="3" />
                </svg>
              </motion.div>
            );
          })}
        </RoundEntrance>
      </Scene>
      <Tray className="!pb-0 !pt-3">
        <ElenisTurn mood={flow.mood} size="clamp(140px, 38vw, 210px)">
          <button type="button" aria-label="Hear the sound" onClick={() => { flow.cancel(); void speakPhoneme(current.sound); }} className="grid h-20 w-24 place-items-center text-[var(--accent)]">
            <SpeakerIcon size={62} />
          </button>
        </ElenisTurn>
      </Tray>
    </GameShell>
  );
}
