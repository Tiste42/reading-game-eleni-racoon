'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import Draggable from '@/components/game/kit/Draggable';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { buildSoundPictureCandidates, selectSoundPictureTargets } from '@/content/earlyRoundBuilders';
import { getInitialSoundGroups } from '@/content/registry';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface Props { worldId: number; onComplete: () => void }

/** Drag everything that begins with the sound into the fiesta basket. */
export default function SoundSorting({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const candidates = useMemo(() => buildSoundPictureCandidates(getInitialSoundGroups(packs), 3, 3, 3), [packs]);
  const session = useContentSession({
    gameId: 'first-sound', historyKey: 'world1-initial-sounds', candidates, count: 3,
    getId: (candidate) => candidate.id, selectItems: selectSoundPictureTargets,
  });
  const rounds = useMemo(() => session.items.map((candidate, index) => ({
    sound: candidate.targetLetter,
    targets: new Set(candidate.targetWords),
    items: shuffleSeeded([...candidate.targetWords, ...candidate.distractorWords], `${session.seed}:items:${index}`),
  })), [session]);
  const [basket, setBasket] = useState<string[]>([]);
  const [over, setOver] = useState(false);

  const flow = useGameFlow({
    worldId, gameId: 'first-sound', total: rounds.length, coins: 5,
    prompt: (round) => [
      { say: 'Tap everything that starts with this sound!' }, { pause: 150 }, { phoneme: rounds[round].sound },
      { pause: 300 }, { options: rounds[round].items }, { pause: 200 }, { phoneme: rounds[round].sound },
    ],
  });
  const current = rounds[flow.round];

  useEffect(() => setBasket([]), [flow.round]);

  const choose = (word: string, element: Element) => {
    if (flow.won || basket.includes(word)) return;
    if (!current.targets.has(word)) {
      flow.miss({ key: word, skill: current.sound, say: async () => { await speakWord(word); await speakPhoneme(current.sound); } });
      return;
    }
    const next = [...basket, word];
    setBasket(next);
    if (next.length < current.targets.size) {
      flow.step({ skill: current.sound, at: element });
      void speakWord(word);
    } else {
      flow.win({ skill: current.sound, at: element, say: () => speakWord(word) });
    }
  };

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!px-3 !pt-3">
        <RoundEntrance id={flow.round} className="grid w-full max-w-lg grid-cols-3 gap-3">
          {current.items.map((word, index) => {
            const gone = basket.includes(word);
            return (
              <Draggable
                key={word}
                label={word}
                disabled={flow.won || gone}
                state={flow.wrongKey === word ? 'wrong' : flow.activeOption === index ? 'spoken' : 'idle'}
                className={`aspect-square w-full p-[9%] ${gone ? '!opacity-0' : ''}`}
                onTap={(element) => choose(word, element)}
                onHover={(zone) => setOver(zone === 'basket')}
                onDrop={(zone, element) => { if (zone === 'basket') choose(word, element); }}
              >
                <WordCard word={word} size="fill" />
              </Draggable>
            );
          })}
        </RoundEntrance>
      </Scene>

      <Tray className="!pt-3">
        <div className="flex items-end justify-center gap-2">
          <EleniCharacter pose={flow.mood} size="clamp(104px, 30vw, 170px)" />
          <motion.div data-drop="basket" animate={{ scale: over ? 1.1 : 1 }} className="relative w-[clamp(180px,52vw,280px)]">
            <div className="absolute inset-x-[8%] top-[-6px] flex h-[62%] items-end justify-center">
              {basket.map((word, index) => (
                <motion.span key={word} initial={{ y: -90, scale: 1.3 }} animate={{ y: 0, scale: 1, rotate: (index - 1) * 14 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="-mx-1.5">
                  <WordCard word={word} size={62} />
                </motion.span>
              ))}
            </div>
            <svg viewBox="0 0 220 150" className="relative block w-full" aria-hidden="true">
              <path d="M14 62 H206 L186 138 Q184 146 174 146 H46 Q36 146 34 138Z" fill="#C9823A" />
              <path d="M22 86 H198 M28 108 H192 M34 130 H186" stroke="#A7631F" strokeWidth="7" />
              <path d="M52 66 L62 144 M88 66 L92 144 M132 66 L128 144 M168 66 L158 144" stroke="#E2A35A" strokeWidth="6" />
              <rect x="6" y="54" width="208" height="19" rx="9.5" fill="#F0387B" />
              <path d="M12 63.5 H208" stroke="#FFC22E" strokeWidth="6" strokeDasharray="10 12" strokeLinecap="round" />
            </svg>
            <button type="button" aria-label="Hear the sound" onClick={() => { flow.cancel(); void speakPhoneme(current.sound); }} className="chunky chunky-accent absolute bottom-[6%] left-1/2 h-[4rem] w-[4rem] -translate-x-1/2 !rounded-full">
              <SpeakerIcon size={36} />
            </button>
          </motion.div>
        </div>
      </Tray>
    </GameShell>
  );
}
