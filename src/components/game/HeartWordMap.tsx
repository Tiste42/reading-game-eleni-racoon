'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ElenisTurn, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { HeartIcon, SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import { HEART_WORDS, heartWordPrompt, REQUIRED_HEART_WORDS } from '@/content/learningIntegrity';
import { speakClip, speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const requiredHeartWords = HEART_WORDS.filter((entry) =>
  REQUIRED_HEART_WORDS.includes(entry.word as (typeof REQUIRED_HEART_WORDS)[number]));
const heartWordId = (entry: (typeof HEART_WORDS)[number]) => entry.word;

/** The recorded sound each fair part really makes in these words. */
const FAIR_SOUND: Record<string, string> = { th: 'th-voiced', w: 'w', s: 's', d: 'd', i: 'i', t: 't', h: 'h', sh: 'sh' };

interface Props { worldId: number; onComplete: () => void }

/** Some letters play fair and some do not. She finds the one that does not. */
export default function HeartWordMap({ worldId, onComplete }: Props) {
  const session = useContentSession({ gameId: 'heart-word-map', candidates: requiredHeartWords, count: 5, getId: heartWordId });
  const rounds = session.items;
  const masterWord = useGameStore((state) => state.masterWord);
  const flow = useGameFlow({
    worldId, gameId: 'heart-word-map', total: rounds.length, coins: 10,
    prompt: (round) => [{ say: heartWordPrompt(rounds[round].word) }],
  });
  const current = rounds[flow.round];

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!justify-end">
        <RoundEntrance id={flow.round} className="relative mt-auto">
          {/* A lamp-lit scroll with the whole word on it. */}
          <div className="rounded-[2rem] border-x-[14px] border-[#B8642B] bg-[#FFF3D6] px-10 py-6 shadow-[0_14px_26px_rgba(0,0,0,0.35)]">
            <div className="font-display text-6xl font-bold lowercase leading-none text-[var(--ink)] sm:text-8xl">{current.word}</div>
          </div>
          <AnimatePresence>
            {flow.won && (
              <motion.span initial={{ scale: 0, y: 40 }} animate={{ scale: [0, 1.4, 1], y: -26 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute left-1/2 top-0 -translate-x-1/2 text-[#F0387B]">
                <HeartIcon size={58} />
              </motion.span>
            )}
          </AnimatePresence>
        </RoundEntrance>
        <ElenisTurn mood={flow.mood} size="clamp(140px, 40vw, 230px)" className="!mt-4">
          <button type="button" aria-label="Hear the word" onClick={() => { flow.cancel(); void speakWord(current.word); }} className="grid h-20 w-20 place-items-center text-[var(--accent)]"><SpeakerIcon size={58} /></button>
        </ElenisTurn>
      </Scene>
      <Tray className="!pt-4">
        <p className="mb-3 text-center font-display text-xl font-semibold text-white">Which part do we learn by heart?</p>
        <RoundEntrance id={flow.round} className="flex justify-center gap-4">
          {current.parts.map((part, index) => {
            const isHeart = index === current.heartIndex;
            const key = `${current.word}-${index}`;
            return (
              <button
                key={key}
                type="button"
                data-testid="heart-part-choice"
                data-state={flow.won ? (isHeart ? 'right' : 'quiet') : flow.wrongKey === key ? 'wrong' : 'idle'}
                disabled={flow.won}
                onClick={(event) => {
                  if (isHeart) {
                    masterWord(current.word);
                    flow.win({ skill: current.word, at: event.currentTarget, say: async () => { await speakWord(current.word); if (flow.round === 0) await speakClip('heart-word'); } });
                  } else {
                    // Her part does make its usual sound, so let her hear that.
                    flow.miss({ key, skill: current.word, say: async () => { if (FAIR_SOUND[part]) await speakPhoneme(FAIR_SOUND[part]); await speakWord(current.word); } });
                  }
                }}
                className="tile h-[7rem] min-w-[6.4rem] flex-1 px-4"
                style={{ maxWidth: '9.5rem' }}
              >
                <span className="font-display text-[clamp(3rem,14vw,4.6rem)] font-bold lowercase leading-none">{part}</span>
              </button>
            );
          })}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
