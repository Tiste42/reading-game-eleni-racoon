'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import { CheckIcon, CrossIcon, SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { buildSoundPictureCandidates, selectSoundPictureTargets } from '@/content/earlyRoundBuilders';
import { getInitialSoundGroups } from '@/content/registry';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface Props { worldId: number; onComplete: () => void }

const POT = ['#D8663A', '#2A9D9A', '#C94277', '#E0A02E'];

/**
 * Hidden things in clay pots. She lifts a lid, hears the word, and has to
 * judge each one herself: does it start with the sound, yes or no?
 */
export default function SoundHunt({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const candidates = useMemo(() => buildSoundPictureCandidates(getInitialSoundGroups(packs), 3, 3, 2), [packs]);
  const session = useContentSession({
    gameId: 'sound-hunt', historyKey: 'world1-initial-sounds', candidates, count: 4,
    getId: (candidate) => candidate.id, selectItems: selectSoundPictureTargets,
  });
  const rounds = useMemo(() => session.items.map((candidate, index) => {
    // One to three of the four pots hold the sound, so counting never helps.
    const hits = Math.min(candidate.targetWords.length, 1 + ((index + 1) % 3));
    const targets = candidate.targetWords.slice(0, hits);
    return {
      sound: candidate.targetLetter,
      targets: new Set(targets),
      items: shuffleSeeded([...targets, ...candidate.distractorWords.slice(0, 4 - hits)], `${session.seed}:pots:${index}`),
    };
  }), [session]);
  const [open, setOpen] = useState<string | null>(null);
  const [judged, setJudged] = useState<string[]>([]);

  const flow = useGameFlow({
    worldId, gameId: 'sound-hunt', total: rounds.length, coins: 8,
    prompt: (round) => [
      ...(round === 0 ? [{ clip: 'sound-hunt-intro' }] : [{ say: 'Which picture starts with this sound?' }]),
      { pause: 120 }, { phoneme: rounds[round].sound },
    ],
  });
  const current = rounds[flow.round];

  useEffect(() => { setOpen(null); setJudged([]); }, [flow.round]);

  const judge = (saysYes: boolean, element: Element) => {
    if (!open || flow.won) return;
    const word = open;
    if (saysYes !== current.targets.has(word)) {
      flow.miss({ key: saysYes ? 'yes' : 'no', skill: current.sound, say: async () => { await speakWord(word); await speakPhoneme(current.sound); } });
      return;
    }
    const next = [...judged, word];
    setJudged(next);
    setOpen(null);
    if (next.length < current.items.length) flow.step({ skill: current.sound, at: element });
    else flow.win({ skill: current.sound, at: element, say: () => speakPhoneme(current.sound) });
  };

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!px-4">
        <RoundEntrance id={flow.round} className="grid w-full max-w-[22rem] grid-cols-2 gap-x-5 gap-y-3">
          {current.items.map((word, index) => {
            const done = judged.includes(word);
            const isOpen = open === word;
            const found = done && current.targets.has(word);
            return (
              <button
                key={word}
                type="button"
                aria-label={isOpen || done ? word : `Clay pot ${index + 1}`}
                disabled={done || flow.won || (open !== null && !isOpen)}
                onClick={() => { setOpen(word); flow.cancel(); void speakWord(word); }}
                className={`relative flex aspect-[1/1.05] items-end justify-center transition-opacity ${done && !found ? 'opacity-35' : open && !isOpen ? 'opacity-60' : ''}`}
              >
                <motion.span
                  initial={false}
                  animate={isOpen || found ? { y: '-34%', scale: 1.08 } : { y: '6%', scale: 0.4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                  className="pointer-events-none absolute bottom-[26%] h-[66%] w-[66%]"
                >
                  {(isOpen || done) && <WordCard word={word} size="fill" />}
                </motion.span>
                <svg viewBox="0 0 160 130" className="relative w-full drop-shadow-[0_8px_6px_rgba(0,0,0,0.28)]" aria-hidden="true">
                  <path d="M26 28 H134 C158 58 146 112 118 124 H42 C14 112 2 58 26 28Z" fill={POT[index]} />
                  <path d="M12 62 Q80 84 148 62" fill="none" stroke="#FFF3DC" strokeWidth="7" strokeDasharray="4 13" strokeLinecap="round" />
                  <path d="M14 84 Q80 106 146 84" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="7" />
                  <rect x="20" y="17" width="120" height="17" rx="8.5" fill="#FFF3DC" />
                </svg>
                <motion.svg
                  viewBox="0 0 160 44"
                  aria-hidden="true"
                  initial={false}
                  animate={isOpen || done ? { y: -118, x: index % 2 ? 46 : -46, rotate: index % 2 ? 40 : -40, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  /* An opened lid flies over the pot above. It must never catch that pot's taps. */
                  className="pointer-events-none absolute bottom-[66%] w-[86%]"
                >
                  <path d="M12 38 Q80 -6 148 38Z" fill={POT[index]} /><rect x="6" y="32" width="148" height="11" rx="5.5" fill="#FFF3DC" /><circle cx="80" cy="11" r="9" fill="#FFF3DC" />
                </motion.svg>
              </button>
            );
          })}
        </RoundEntrance>
      </Scene>

      <Tray className="!pt-4">
        <div className="flex items-end justify-center gap-4">
          <EleniCharacter pose={flow.mood} size="clamp(96px, 27vw, 160px)" />
          <div className="flex flex-1 items-center justify-center gap-4 pb-3">
            {/* Swapped at once, so yes and no are there the moment a pot opens. */}
              {open ? (
                <motion.div key="judge" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.16 }} className="flex gap-4">
                  <button type="button" aria-label="Yes, it starts with the sound" onClick={(event) => judge(true, event.currentTarget)} className={`chunky chunky-yes h-[5.4rem] w-[5.4rem] ${flow.wrongKey === 'yes' ? 'shake' : ''}`}><CheckIcon size={50} /></button>
                  <button type="button" aria-label="No, it does not" onClick={(event) => judge(false, event.currentTarget)} className={`chunky chunky-no h-[5.4rem] w-[5.4rem] ${flow.wrongKey === 'no' ? 'shake' : ''}`}><CrossIcon size={48} /></button>
                </motion.div>
              ) : (
                <motion.div key="sound" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.16 }}>
                  <button type="button" aria-label="Hear the sound" onClick={() => { flow.cancel(); void speakPhoneme(current.sound); }} className="chunky chunky-accent h-[5.4rem] w-[8rem]"><SpeakerIcon size={54} /></button>
                </motion.div>
              )}
          </div>
        </div>
      </Tray>
    </GameShell>
  );
}
