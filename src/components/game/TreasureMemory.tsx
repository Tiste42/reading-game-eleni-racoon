'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { Scene, Tray } from '@/components/game/kit/parts';
import { SpeakerIcon, StarIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import { buildPrintAudioCards, REQUIRED_HEART_WORDS, type MemoryCard } from '@/content/learningIntegrity';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const PAIRS = 4;
const PROMPT = 'Match each printed word to its sound!';
const heartWordId = (word: string) => word;

interface Props { worldId: number; onComplete: () => void }

/** Memory with a twist: one card shows a heart word, its partner says it. */
export default function TreasureMemory({ worldId, onComplete }: Props) {
  const mastered = useGameStore((state) => state.masteredWords);
  const [pool] = useState(() => {
    const known = REQUIRED_HEART_WORDS.filter((word) => mastered.includes(word));
    // Words she has mapped come first. If there are too few, top up instead of
    // sending her away: hearing and matching a new one still teaches it.
    return known.length >= PAIRS ? known : [...known, ...REQUIRED_HEART_WORDS.filter((word) => !known.includes(word))].slice(0, PAIRS);
  });
  const session = useContentSession({ gameId: 'treasure-memory', candidates: pool, count: PAIRS, getId: heartWordId });
  const cards = useMemo(() => shuffleSeeded(buildPrintAudioCards(session.items), `${session.seed}:cards`), [session]);
  const masterWord = useGameStore((state) => state.masterWord);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const flow = useGameFlow({
    worldId, gameId: 'treasure-memory', total: session.items.length, coins: 10,
    prompt: (round) => (round === 0 ? [{ say: PROMPT }] : []),
  });

  const flip = (card: MemoryCard, element: Element) => {
    if (open.length >= 2 || open.includes(card.id) || matched.includes(card.word) || flow.won) return;
    const next = [...open, card.id];
    setOpen(next);
    flow.cancel();
    if (card.kind === 'audio') void speakWord(card.word);
    if (next.length < 2) return;
    const first = cards.find((entry) => entry.id === next[0])!;
    if (first.word === card.word) {
      masterWord(card.word);
      setMatched((current) => [...current, card.word]);
      setOpen([]);
      flow.win({ skill: card.word, at: element, say: () => speakWord(card.word) });
    } else {
      // Two different kinds is a real try; two of the same kind is just looking.
      if (first.kind !== card.kind) useGameStore.getState().recordSoundAttempt(first.word, false);
      setTimeout(() => setOpen([]), 1250);
    }
  };

  return (
    <GameShell {...flow.shell} onReplay={() => { void speak(PROMPT); }} words={session.items} onBack={onComplete}>
      <Scene className="!px-3">
        <div className="grid w-full max-w-lg grid-cols-4 gap-2.5">
          {cards.map((card) => {
            const done = matched.includes(card.word);
            const up = open.includes(card.id) || done;
            return (
              <button
                key={card.id}
                type="button"
                data-testid="treasure-memory-card"
                data-card-kind={card.kind}
                aria-label={up ? (card.kind === 'print' ? card.word : 'Sound card') : 'Hidden treasure card'}
                disabled={up}
                onClick={(event) => flip(card, event.currentTarget)}
                className="relative aspect-[3/4] w-full [perspective:600px]"
              >
                <motion.span
                  initial={false}
                  animate={{ rotateY: up ? 180 : 0, scale: done ? 0.94 : 1 }}
                  transition={{ duration: 0.38, ease: 'easeOut' }}
                  className="absolute inset-0 [transform-style:preserve-3d]"
                >
                  <span className="absolute inset-0 grid place-items-center rounded-2xl border-4 border-[#FFD77A] bg-[#B3352B] text-[#FFD77A] shadow-[0_6px_0_#7E1F18] [backface-visibility:hidden]">
                    <span className="absolute inset-1.5 rounded-xl border-2 border-dashed border-[#FFD77A]/60" />
                    <StarIcon size={38} />
                  </span>
                  <span className={`absolute inset-0 grid place-items-center rounded-2xl border-4 shadow-[0_6px_0_#D3A85C] [backface-visibility:hidden] [transform:rotateY(180deg)] ${done ? 'border-[#3BB273] bg-[#EAFBEF]' : 'border-[#FFD77A] bg-[#FFF8E6]'}`}>
                    {card.kind === 'print' || done
                      ? <span className="font-display text-[clamp(1.55rem,7.4vw,2.7rem)] font-bold text-[var(--ink)]">{card.word}</span>
                      : <span className="text-[var(--accent)]"><SpeakerIcon size={44} /></span>}
                  </span>
                </motion.span>
              </button>
            );
          })}
        </div>
      </Scene>
      <Tray className="!pb-0 !pt-3">
        <div className="flex items-end justify-center gap-4">
          <EleniCharacter pose={flow.mood} size="clamp(130px, 35vw, 210px)" />
          <div className="mb-8 grid grid-cols-2 gap-2" aria-hidden="true">
            {session.items.map((word) => (
              <span key={word} className={`grid h-11 min-w-[3.6rem] place-items-center rounded-full px-3 font-display text-xl font-bold ${matched.includes(word) ? 'bg-[#FFD77A] text-[#5A2A10]' : 'bg-white/20 text-transparent'}`}>{matched.includes(word) ? word : '·'}</span>
            ))}
          </div>
        </div>
      </Tray>
    </GameShell>
  );
}
