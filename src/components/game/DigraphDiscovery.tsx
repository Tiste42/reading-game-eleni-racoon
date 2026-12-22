'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import Draggable from '@/components/game/kit/Draggable';
import { ElenisTurn, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { hasChildIdentifiablePicture } from '@/content/pictureQuality';
import { selectTargets, shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

type Digraph = 'sh' | 'ch' | 'th';
type DigraphPhoneme = Digraph | 'th-voiced';
type DigraphWord = { word: string; digraph: Digraph; phonemeId: DigraphPhoneme };

// Per-word "The word is X. Which two letters..." lines are recorded for all
const DIGRAPH_WORDS: DigraphWord[] = [
  { word: 'ship', digraph: 'sh', phonemeId: 'sh' },
  { word: 'shop', digraph: 'sh', phonemeId: 'sh' },
  { word: 'shed', digraph: 'sh', phonemeId: 'sh' },
  { word: 'shin', digraph: 'sh', phonemeId: 'sh' },
  { word: 'chip', digraph: 'ch', phonemeId: 'ch' },
  { word: 'chop', digraph: 'ch', phonemeId: 'ch' },
  { word: 'chat', digraph: 'ch', phonemeId: 'ch' },
  { word: 'chin', digraph: 'ch', phonemeId: 'ch' },
  { word: 'thin', digraph: 'th', phonemeId: 'th' },
  { word: 'this', digraph: 'th', phonemeId: 'th-voiced' },
  { word: 'that', digraph: 'th', phonemeId: 'th-voiced' },
  { word: 'them', digraph: 'th', phonemeId: 'th-voiced' },
];
const OPTIONS: Digraph[] = ['sh', 'ch', 'th'];
const LAMPS: Record<Digraph, string> = { sh: '#2F9FD0', ch: '#2FA36B', th: '#8A5BD6' };
const digraphWordId = (entry: DigraphWord) => entry.word;

function selectBalancedRounds(
  candidates: readonly DigraphWord[],
  options: { count: number; seed: string; recentIds?: string[]; getId: (item: DigraphWord) => string },
) {
  const pick = (label: string, pool: DigraphWord[], count: number) => selectTargets(pool, {
    ...options,
    count,
    seed: `${options.seed}:${label}`,
  });
  const rounds = [
    ...pick('sh', candidates.filter((entry) => entry.phonemeId === 'sh'), 2),
    ...pick('ch', candidates.filter((entry) => entry.phonemeId === 'ch'), 2),
    ...pick('th-unvoiced', candidates.filter((entry) => entry.phonemeId === 'th'), 1),
    ...pick('th-voiced', candidates.filter((entry) => entry.phonemeId === 'th-voiced'), 1),
  ];
  return shuffleSeeded(rounds, `${options.seed}:balanced`).slice(0, options.count);
}

interface Props { worldId: number; onComplete: () => void }

/** Two letters, one sound. Pour the right pair out of its lamp to start the word. */
export default function DigraphDiscovery({ worldId, onComplete }: Props) {
  const session = useContentSession({
    gameId: 'digraph-discovery', candidates: DIGRAPH_WORDS, count: 6, getId: digraphWordId, selectItems: selectBalancedRounds,
  });
  const rounds = session.items;
  const masterWord = useGameStore((state) => state.masterWord);
  const teachPhoneme = useGameStore((state) => state.teachPhoneme);
  const [over, setOver] = useState(false);
  const flow = useGameFlow({
    worldId, gameId: 'digraph-discovery', total: rounds.length, coins: 10,
    prompt: (round) => [{ say: `The word is ${rounds[round].word}. Which two letters make the special sound? Is it sh, ch, or th?` }],
  });
  const { word, digraph, phonemeId } = rounds[flow.round];

  const choose = (pick: Digraph, element: Element | null) => {
    if (pick === digraph) {
      teachPhoneme(phonemeId);
      masterWord(word);
      flow.win({ skill: phonemeId, at: element, say: async () => { await speakPhoneme(phonemeId); await speakWord(word); } });
    } else {
      // The sound she picked, then the word: she can hear that it is not in there.
      flow.miss({ key: pick, skill: phonemeId, say: async () => { await speakPhoneme(pick); await speakWord(word); } });
    }
  };

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!justify-end">
        <div className="mb-auto mt-6 h-[clamp(96px,26vw,150px)]">
          {flow.won && hasChildIdentifiablePicture(word) && (
            <motion.div initial={{ scale: 0, y: 120 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 14 }} className="bubble h-full p-3">
              <WordCard word={word} size="fill" className="aspect-square !w-auto" />
            </motion.div>
          )}
        </div>
        <RoundEntrance id={flow.round} className="flex items-center gap-2 rounded-[2rem] border-b-[9px] border-[#C98C43] bg-[#FFF1D2] px-5 py-4 shadow-[0_14px_24px_rgba(0,0,0,0.32)]">
          <span
            data-drop={flow.won ? undefined : 'start'}
            className={`grid h-[clamp(84px,23vw,120px)] w-[clamp(104px,31vw,160px)] place-items-center rounded-[1.4rem] font-display text-[clamp(3.4rem,17vw,5.6rem)] font-bold leading-none transition-transform ${flow.won ? 'text-white' : `border-4 border-dashed border-[#C98C43] ${over ? 'scale-105 bg-white' : 'bg-white/50'}`}`}
            style={flow.won ? { background: LAMPS[digraph] } : undefined}
          >
            {flow.won && <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 13 }}>{digraph}</motion.span>}
          </span>
          <span className="font-display text-[clamp(3.4rem,17vw,5.6rem)] font-bold leading-none text-[var(--ink)]">{word.slice(2)}</span>
        </RoundEntrance>
        <ElenisTurn mood={flow.mood} size="clamp(130px, 36vw, 210px)" className="!mt-4">
          <button type="button" aria-label="Hear the word" onClick={() => { flow.cancel(); void speakWord(word); }} className="grid h-[4.5rem] w-20 place-items-center text-[var(--accent)]"><SpeakerIcon size={56} /></button>
        </ElenisTurn>
      </Scene>
      <Tray className="!pt-8">
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-4">
          {OPTIONS.map((option) => (
            <Draggable
              key={option}
              label={option}
              disabled={flow.won}
              state={tileState(flow, option, option === digraph)}
              className="aspect-[6/5] w-full"
              onHover={(zone) => setOver(zone === 'start')}
              onTap={(element) => choose(option, element)}
              onDrop={(zone, element) => { if (zone === 'start') choose(option, element); }}
            >
              <span className="font-display text-[clamp(2.6rem,12vw,4rem)] font-bold leading-none" style={{ color: LAMPS[option] }}>{option}</span>
            </Draggable>
          ))}
        </div>
      </Tray>
    </GameShell>
  );
}
