'use client';

import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { PictureTile, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import SentenceReader, { ReadItButton } from '@/components/game/kit/SentenceReader';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import { CONNECTED_COMPREHENSION_ROUNDS } from '@/content/connectedText';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useContentSession } from '@/lib/useContentSession';

const comprehensionId = (candidate: (typeof CONNECTED_COMPREHENSION_ROUNDS)[number]) => `${candidate.sentence}:${candidate.question}`;

interface Props { worldId: number; onComplete: () => void }

/** A painted sign over a market stall. Read it, then answer one question. */
export default function SoukSentences({ worldId, onComplete }: Props) {
  const session = useContentSession({
    gameId: 'souk-sentences', historyKey: 'connected-comprehension', candidates: CONNECTED_COMPREHENSION_ROUNDS, count: 6, getId: comprehensionId,
  });
  const rounds = useMemo(() => session.items.map((item, index) => ({
    ...item, choices: shuffleSeeded(item.options, `${session.seed}:choices:${index}`),
  })), [session]);
  const [asked, setAsked] = useState(-1);
  const [readThrough, setReadThrough] = useState(-1);
  const flow = useGameFlow({
    worldId, gameId: 'souk-sentences', total: rounds.length, coins: 12, promptKey: asked,
    prompt: (round) => [{ say: asked === round ? rounds[round].question : 'Read the sentence!' }],
  });
  const current = rounds[flow.round];

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.correct)} onBack={onComplete}>
      <Scene className="!justify-end">
        <RoundEntrance id={flow.round} className="relative mt-auto w-full max-w-xl">
          <div aria-hidden="true" className="flex h-12 overflow-hidden rounded-t-[1.6rem]">
            {Array.from({ length: 9 }, (_, i) => <span key={i} className="h-full flex-1 rounded-b-full" style={{ background: ['#D8442F', '#FFF1D2', '#1F9AA6', '#FFF1D2'][i % 4] }} />)}
          </div>
          <div className="-mt-4 rounded-[1.4rem] border-[9px] border-[#9A5524] bg-[#FFF6E0] px-3 py-6 shadow-[0_14px_26px_rgba(0,0,0,0.35)]">
            <SentenceReader sentence={current.sentence} onReadThrough={() => setReadThrough(flow.round)} />
          </div>
        </RoundEntrance>
        <EleniCharacter pose={flow.mood} size="clamp(140px, 40vw, 230px)" className="-mb-2 mt-3" />
      </Scene>
      <Tray>
        {asked !== flow.round ? (
          <ReadItButton ready={readThrough === flow.round} onClick={() => setAsked(flow.round)} />
        ) : (
          <RoundEntrance id={`${flow.round}-answers`} className="grid grid-cols-3 gap-3">
            {current.choices.map((option) => (
              <PictureTile
                key={option}
                word={option}
                data-testid="souk-picture-choice"
                state={tileState(flow, option, option === current.correct)}
                disabled={flow.won}
                onClick={(event) => {
                  if (option === current.correct) flow.win({ skill: 'sentences', at: event.currentTarget, say: () => speakWord(option) });
                  else flow.miss({ key: option, skill: 'sentences', say: () => speak(current.question) });
                }}
              />
            ))}
          </RoundEntrance>
        )}
      </Tray>
    </GameShell>
  );
}
