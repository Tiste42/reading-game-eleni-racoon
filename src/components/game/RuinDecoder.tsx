'use client';

import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { PictureTile, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import SandCover from '@/components/game/kit/SandCover';
import SlideWord from '@/components/game/kit/SlideWord';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import { WORLD_5_DECODER_ROUNDS } from '@/content/world5Content';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const decoderRoundId = (round: (typeof WORLD_5_DECODER_ROUNDS)[number]) => round.word;

interface Props { worldId: number; onComplete: () => void }

/** Rub the sand off an old stone, blend what is carved there, find its picture. */
export default function RuinDecoder({ worldId, onComplete }: Props) {
  const session = useContentSession({ gameId: 'ruin-decoder', candidates: WORLD_5_DECODER_ROUNDS, count: 5, getId: decoderRoundId });
  const masterWord = useGameStore((state) => state.masterWord);
  const rounds = useMemo(() => session.items.map((item, index) => ({
    word: item.word,
    units: item.units.map((text) => ({ text, phonemeId: text })),
    choices: shuffleSeeded([item.word, ...item.distractors], `${session.seed}:pictures:${index}`),
  })), [session]);
  const [cleared, setCleared] = useState(-1);
  const flow = useGameFlow({
    worldId, gameId: 'ruin-decoder', total: rounds.length, coins: 10,
    prompt: [{ say: 'Read the ancient word! Which picture matches?' }],
  });
  const { word, units, choices } = rounds[flow.round];
  const readable = cleared === flow.round;

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.word)} onBack={onComplete}>
      <Scene className="!justify-end">
        <RoundEntrance id={flow.round} className="relative mt-auto w-full max-w-lg">
          <svg viewBox="0 0 400 60" aria-hidden="true" className="relative z-0 -mb-5 block w-full"><path d="M20 60 L44 20 H356 L380 60Z" fill="#C58A4A" /><path d="M44 20 H356" stroke="#E2B277" strokeWidth="8" strokeLinecap="round" /><circle cx="200" cy="40" r="11" fill="#2F9FA8" /><circle cx="160" cy="42" r="7" fill="#D94E3B" /><circle cx="240" cy="42" r="7" fill="#D94E3B" /></svg>
          <div className="relative rounded-[1.6rem] border-[10px] border-[#C58A4A] bg-[#F7E3BD] px-6 pb-5 pt-6 shadow-[inset_0_6px_18px_rgba(120,72,20,0.35),0_16px_26px_rgba(0,0,0,0.35)]">
            <SlideWord units={units} showHint={readable && flow.round === 0} disabled={flow.won || !readable} />
            <SandCover onClear={() => setCleared(flow.round)} />
          </div>
        </RoundEntrance>
        <EleniCharacter pose={flow.mood} size="clamp(130px, 37vw, 220px)" className="-mb-2 mt-3" />
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-3">
          {choices.map((choice) => (
            <PictureTile
              key={choice}
              word={choice}
              state={tileState(flow, choice, choice === word)}
              disabled={flow.won}
              onClick={(event) => {
                if (choice === word) {
                  masterWord(word);
                  flow.win({ skill: word, at: event.currentTarget, say: () => speakWord(word) });
                } else {
                  flow.miss({ key: choice, skill: word, say: () => speakWord(choice) });
                }
              }}
            />
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
