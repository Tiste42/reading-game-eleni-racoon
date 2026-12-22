'use client';

import { useMemo } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import SentenceReader from '@/components/game/kit/SentenceReader';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { BEACH_SCENE_ROUNDS, type SceneCard } from '@/content/connectedText';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakWord } from '@/lib/speech';
import { useContentSession } from '@/lib/useContentSession';

const sceneId = (round: (typeof BEACH_SCENE_ROUNDS)[number]) => round.sentence;
const cardKey = (card: SceneCard) => `${card.subject} on ${card.place}`;

/** Where "on top" is in each place picture: [bottom of the rider, rider width] in %. */
const TOP_OF: Record<string, [number, number]> = { ship: [40, 40], log: [44, 48], bed: [42, 44], rug: [26, 50], bus: [58, 42] };

function Snapshot({ card }: { card: SceneCard }) {
  const [bottom, width] = TOP_OF[card.place] ?? [45, 45];
  return (
    <span className="relative block aspect-square w-full overflow-hidden rounded-lg bg-[linear-gradient(180deg,#BDEBFA_0_58%,#F5DCA2_58%)]">
      <span className="absolute bottom-[3%] left-[11%] w-[78%]"><WordCard word={card.place} size="fill" /></span>
      <span className="absolute left-1/2 -translate-x-1/2" style={{ bottom: `${bottom}%`, width: `${width}%` }}><WordCard word={card.subject} size="fill" /></span>
    </span>
  );
}

interface Props { worldId: number; onComplete: () => void }

/**
 * Three snapshots, one true. One wrong photo has the right animal, the other the
 * right place, so catching a single word is never enough.
 */
export default function BeachDetective({ worldId, onComplete }: Props) {
  const session = useContentSession({ gameId: 'beach-detective', candidates: BEACH_SCENE_ROUNDS, count: 6, getId: sceneId });
  const rounds = useMemo(() => session.items.map((item, index) => ({
    ...item, cards: shuffleSeeded([item.correct, ...item.decoys], `${session.seed}:photos:${index}`),
  })), [session]);
  const flow = useGameFlow({
    worldId, gameId: 'beach-detective', total: rounds.length, coins: 12,
    prompt: [{ say: 'Read the sentence! Which picture matches?' }],
  });
  const current = rounds[flow.round];
  const answer = cardKey(current.correct);
  const name = async (card: SceneCard) => { await speakWord(card.subject); await speakWord(card.place); };

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.correct.subject)} onBack={onComplete}>
      <Scene className="!justify-end">
        <RoundEntrance id={flow.round} className="relative mt-auto w-full max-w-xl rounded-[1.4rem] bg-[#FFFDF3] px-3 pb-6 pt-8 shadow-[0_8px_0_#D9CC9C,0_18px_26px_rgba(0,0,0,0.28)]">
          <span aria-hidden="true" className="absolute left-1/2 top-[-13px] h-7 w-24 -translate-x-1/2 -rotate-2 bg-[#FFC94D]/90" />
          <SentenceReader sentence={current.sentence} />
        </RoundEntrance>
        <div className="mt-3 flex items-end">
          <EleniCharacter pose={flow.mood} size="clamp(140px, 40vw, 230px)" className="-mb-2" />
          <svg viewBox="0 0 90 110" aria-hidden="true" className="-ml-7 mb-5 w-[clamp(56px,16vw,92px)] -rotate-12 drop-shadow-lg"><path d="M52 66 L76 102" stroke="#7A4C22" strokeWidth="13" strokeLinecap="round" /><circle cx="38" cy="38" r="31" fill="rgba(214,246,255,0.6)" stroke="#F0A92C" strokeWidth="9" /><path d="M22 34 Q26 20 40 19" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></svg>
        </div>
      </Scene>
      <Tray className="!pt-5">
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-2.5">
          {current.cards.map((card, index) => {
            const key = cardKey(card);
            return (
              <button
                key={key}
                type="button"
                aria-label={key}
                data-testid="beach-photo-choice"
                data-state={tileState(flow, key, key === answer)}
                disabled={flow.won}
                onClick={(event) => {
                  if (key === answer) flow.win({ skill: 'sentences', at: event.currentTarget, say: () => name(card) });
                  // Name what her photo shows; the sentence is still hers to check.
                  else flow.miss({ key, skill: 'sentences', say: () => name(card) });
                }}
                className="tile w-full !rounded-xl p-[4%] pb-[14%]"
                style={{ rotate: `${[-2, 1, 2.5][index]}deg` }}
              >
                <Snapshot card={card} />
              </button>
            );
          })}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
