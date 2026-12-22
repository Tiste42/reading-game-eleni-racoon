'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { ElenisTurn, Scene, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { useWordRounds } from '@/components/game/kit/useWordRounds';
import GameShell from '@/components/ui/GameShell';
import { CheckIcon, SpeakerIcon } from '@/components/ui/Icons';
import WordCard from '@/components/ui/WordCard';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import type { SpeechPart } from '@/lib/useGameSpeech';

interface Props { worldId: number; onComplete: () => void }

/**
 * Blending by ear alone: no letters on screen. She hears three sounds, holds
 * them together in her head, and searches the misty coast for that thing.
 */
export default function SoundTelescope({ worldId, onComplete }: Props) {
  const { rounds, words } = useWordRounds({ gameId: 'sound-telescope', activity: 'blend-to-picture', count: 6, choiceCount: 4 });
  const [spot, setSpot] = useState<string | null>(null);
  const [lit, setLit] = useState(-1);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const coast = useRef<HTMLDivElement>(null);
  const sounding = useRef(0);
  const masterWord = useGameStore((state) => state.masterWord);

  const flow = useGameFlow({
    worldId, gameId: 'sound-telescope', total: rounds.length, coins: 10,
    prompt: (round) => [
      round === 0 ? { clip: 'sound-telescope-intro' } : { say: 'What word is this?' },
      { pause: 180 },
      ...rounds[round].entry.units.flatMap((unit): SpeechPart[] => [{ phoneme: unit.phonemeId }, { pause: 140 }]),
    ],
  });
  const { entry, choices } = rounds[flow.round];
  const chosen = choices.find((choice) => choice.id === spot);

  useEffect(() => {
    setSpot(null);
    setLens(null);
    return () => { sounding.current += 1; };
  }, [flow.round]);

  const sayAll = async () => {
    const run = ++sounding.current;
    for (let index = 0; index < entry.units.length; index += 1) {
      if (run !== sounding.current) return;
      setLit(index);
      await speakPhoneme(entry.units[index].phonemeId);
      await new Promise((resolve) => setTimeout(resolve, 90));
    }
    if (run === sounding.current) setLit(-1);
  };

  const lookAt = (clientX: number, clientY: number) => {
    const box = coast.current?.getBoundingClientRect();
    if (!box || flow.won) return;
    const x = Math.max(0, Math.min(box.width, clientX - box.left));
    const y = Math.max(0, Math.min(box.height, clientY - box.top));
    setLens({ x, y });
    setSpot(choices[(y < box.height / 2 ? 0 : 2) + (x < box.width / 2 ? 0 : 1)]?.id ?? null);
  };

  const answer = (element: Element) => {
    if (!chosen) return;
    if (chosen.id === entry.id) {
      masterWord(entry.text);
      flow.win({ skill: entry.text, at: element, say: () => speakWord(entry.text) });
    } else {
      flow.miss({ key: chosen.id, skill: entry.text, say: sayAll });
      setSpot(null);
      setLens(null);
    }
  };

  return (
    <GameShell {...flow.shell} words={words} onBack={onComplete}>
      <Scene className="!px-3 !pt-3">
        <div
          ref={coast}
          className="relative grid aspect-square w-full max-w-[min(26rem,44vh)] touch-none grid-cols-2 gap-3 rounded-[2.2rem] border-[7px] border-[#8A5A2B] bg-[#CFEAF5]/85 p-3 shadow-[0_10px_0_#5F3B19,0_20px_30px_rgba(0,0,0,0.3)]"
          onPointerDown={(event) => lookAt(event.clientX, event.clientY)}
          onPointerMove={(event) => { if (event.buttons || event.pointerType === 'touch') lookAt(event.clientX, event.clientY); }}
        >
          {choices.map((choice) => {
            const clear = spot === choice.id || flow.won;
            const state = tileState(flow, choice.id, choice.id === entry.id);
            return (
              <button
                key={choice.id}
                type="button"
                aria-label={clear ? choice.text : 'Something in the mist'}
                disabled={flow.won}
                onClick={(event) => { if (event.detail === 0) { setSpot(choice.id); setLens(null); } }}
                className={`relative grid min-h-0 place-items-center overflow-hidden rounded-[1.5rem] p-2 transition-colors ${state === 'right' ? 'bg-[#E5FBE0] ring-[6px] ring-[#8BE39D]' : 'bg-white/60'}`}
              >
                <span
                  className="pointer-events-none block h-full w-full min-h-0 transition-[filter,transform,opacity] duration-300"
                  style={{
                    filter: clear ? 'none' : 'blur(15px) saturate(0.35)',
                    transform: clear ? 'scale(1)' : 'scale(0.82)',
                    opacity: flow.won && choice.id !== entry.id ? 0.3 : clear ? 1 : 0.65,
                  }}
                >
                  <WordCard word={choice.text} size="fill" />
                </span>
              </button>
            );
          })}
          {lens && !flow.won && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 h-28 w-28 rounded-full border-[9px] border-[#C98B2B] shadow-[0_0_0_4px_#7A4E12,0_10px_18px_rgba(0,0,0,0.35),inset_0_0_18px_rgba(255,255,255,0.7)]"
              initial={false}
              animate={{ x: lens.x - 62, y: lens.y - 62 }}
              transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            />
          )}
        </div>
        <ElenisTurn mood={flow.mood} size="clamp(92px, 25vw, 150px)" className="mt-3">
          <button type="button" onClick={() => { flow.cancel(); void sayAll(); }} aria-label="Hear the sounds" className="flex items-center gap-3">
            <SpeakerIcon size={36} className="text-[var(--accent)]" />
            {entry.units.map((_, index) => (
              <motion.span
                key={index}
                animate={{ scale: lit === index ? 1.45 : 1, backgroundColor: lit === index ? '#FF8A1F' : '#CFE3EE' }}
                className="h-7 w-7 rounded-full"
              />
            ))}
          </button>
        </ElenisTurn>
      </Scene>
      <Tray className="!pt-5">
        <button
          type="button"
          disabled={!chosen || flow.won}
          onClick={(event) => answer(event.currentTarget)}
          className="chunky chunky-yes h-[4.6rem] w-full gap-3 text-2xl"
        >
          <CheckIcon size={34} />I found it!
        </button>
      </Tray>
    </GameShell>
  );
}
