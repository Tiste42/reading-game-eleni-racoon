'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import Draggable from '@/components/game/kit/Draggable';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import SentenceReader from '@/components/game/kit/SentenceReader';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { CONNECTED_COMPREHENSION_ROUNDS } from '@/content/connectedText';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useContentSession } from '@/lib/useContentSession';

const comicPanelId = (panel: (typeof CONNECTED_COMPREHENSION_ROUNDS)[number]) => `${panel.sentence}:${panel.question}`;
const PANEL = ['#FFD84D', '#6FD3F2', '#FF9CC2', '#A7E36B', '#C6A6FF'];

interface Props { worldId: number; onComplete: () => void }

/** She draws the comic: read the caption, then drop in who or what it is about. */
export default function ComicCreator({ worldId, onComplete }: Props) {
  const session = useContentSession({
    gameId: 'comic-creator', historyKey: 'connected-comprehension', candidates: CONNECTED_COMPREHENSION_ROUNDS, count: 5, getId: comicPanelId,
  });
  const rounds = useMemo(() => session.items.map((item, index) => ({
    ...item, choices: shuffleSeeded(item.options, `${session.seed}:stickers:${index}`),
  })), [session]);
  const [over, setOver] = useState(false);
  const flow = useGameFlow({
    worldId, gameId: 'comic-creator', total: rounds.length, coins: 12,
    prompt: (round) => [{ say: 'Read the sentence!' }, { pause: 2600 }, { say: rounds[round].question }],
  });
  const current = rounds[flow.round];
  const color = PANEL[flow.round % PANEL.length];

  const place = (option: string, element: Element | null) => {
    if (option === current.correct) flow.win({ skill: 'sentences', at: document.querySelector('[data-drop="panel"]') ?? element, say: () => speakWord(option) });
    else flow.miss({ key: option, skill: 'sentences', say: () => speak(current.question) });
  };

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.correct)} onBack={onComplete}>
      <Scene className="!justify-end">
        {/* Finished panels line up like a real strip. */}
        <div className="mt-3 flex w-full max-w-md justify-center gap-2">
          {rounds.map((round, index) => (
            <span key={round.sentence} className="grid aspect-square w-[17%] place-items-center border-[3px] border-[#1B1B2B] bg-white/50 p-1" style={index < flow.round ? { background: PANEL[index % PANEL.length] } : undefined}>
              {index < flow.round && <WordCard word={round.correct} size="fill" />}
            </span>
          ))}
        </div>
        <RoundEntrance id={flow.round} className="mb-5 mt-auto w-full max-w-md -rotate-1 border-[6px] border-[#1B1B2B] bg-white shadow-[9px_11px_0_rgba(27,27,43,0.45)]">
          <div
            data-drop="panel"
            className="relative flex h-[clamp(170px,27vh,280px)] items-end justify-center gap-2 overflow-hidden border-b-[6px] border-[#1B1B2B]"
            style={{ background: `radial-gradient(circle at 2px 2px, rgba(27,27,43,0.16) 2px, transparent 2.6px) 0 0 / 14px 14px, ${color}` }}
          >
            {flow.won && <span aria-hidden="true" className="sunburst absolute inset-0 opacity-60" />}
            <EleniCharacter pose={flow.mood} size="clamp(110px, 31vw, 170px)" className="relative -mb-2" />
            <span className={`relative mb-4 grid h-[clamp(110px,31vw,160px)] w-[clamp(110px,31vw,160px)] place-items-center rounded-2xl transition-transform ${flow.won ? '' : `border-[5px] border-dashed border-[#1B1B2B]/60 ${over ? 'scale-110 bg-white/80' : 'bg-white/45'}`}`}>
              {flow.won
                ? <motion.span initial={{ scale: 0.2, rotate: -20 }} animate={{ scale: 1.15, rotate: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 12 }} className="h-full w-full"><WordCard word={current.correct} size="fill" /></motion.span>
                : <span className="font-display text-6xl font-bold text-[#1B1B2B]/45">?</span>}
            </span>
          </div>
          <div className="px-2 py-4"><SentenceReader sentence={current.sentence} size="md" /></div>
        </RoundEntrance>
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="grid grid-cols-3 gap-3">
          {current.choices.map((option) => (
            <Draggable
              key={option}
              label={option}
              disabled={flow.won}
              state={tileState(flow, option, option === current.correct)}
              className="aspect-square w-full p-[8%]"
              onHover={(zone) => setOver(zone === 'panel')}
              onTap={(element) => place(option, element)}
              onDrop={(zone, element) => { if (zone === 'panel') place(option, element); }}
            >
              <WordCard word={option} size="fill" />
            </Draggable>
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
