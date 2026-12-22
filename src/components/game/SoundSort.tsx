'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import Draggable from '@/components/game/kit/Draggable';
import { Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { getPracticedPhonemes } from '@/content/progression';
import { getInitialSoundGroups, type ResolvedSoundGroup } from '@/content/registry';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface SortCandidate { id: string; groups: [ResolvedSoundGroup, ResolvedSoundGroup] }

const SAFE_PAIRINGS = [['s', 't'], ['p', 'n'], ['e', 'l'], ['b', 'm'], ['c', 'f'], ['d', 'r'], ['h', 'j']] as const;
const candidateId = (candidate: SortCandidate) => candidate.id;
const BASKETS = [{ body: '#E2558F', rim: '#FFC2DA' }, { body: '#4C9AD6', rim: '#CBE6FA' }];

interface Props { worldId: number; onComplete: () => void }

/** One picture at a time, two letter baskets. Drag it to the letter it starts with. */
export default function SoundSort({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const practiced = useMemo(() => getPracticedPhonemes(packs, taught), [packs, taught]);
  const groups = useMemo(() => getInitialSoundGroups(packs, practiced), [packs, practiced]);
  const candidates = useMemo<SortCandidate[]>(() => {
    const byLetter = new Map(groups.map((group) => [group.letter, group]));
    return SAFE_PAIRINGS.flatMap(([left, right]) => {
      const a = byLetter.get(left);
      const b = byLetter.get(right);
      return a && b && a.words.length >= 2 && b.words.length >= 2 ? [{ id: `${left}-${right}`, groups: [a, b] as [ResolvedSoundGroup, ResolvedSoundGroup] }] : [];
    });
  }, [groups]);
  const session = useContentSession({ gameId: 'sound-sort', candidates, count: 3, getId: candidateId });
  const [rounds] = useState(() => session.items.map((candidate) => ({
    letters: candidate.groups.map((group) => ({ letter: group.letter, phonemeId: group.phonemeId })),
    items: shuffleSeeded(candidate.groups.flatMap((group, side) =>
      shuffleSeeded(group.words, `${session.seed}:${candidate.id}:${group.id}`).slice(0, 2).map((word) => ({ word: word.text, side })),
    ), `${session.seed}:${candidate.id}:items`),
  })));
  const masterPhoneme = useGameStore((state) => state.masterPhoneme);
  const [index, setIndex] = useState(0);
  const [over, setOver] = useState<string | null>(null);

  const flow = useGameFlow({
    worldId, gameId: 'sound-sort', total: rounds.length, coins: 8, promptKey: index,
    prompt: (round) => [
      ...(index === 0 ? [{ say: 'What letter does it start with?' }, { pause: 120 }] : []),
      { say: rounds[round].items[Math.min(index, rounds[round].items.length - 1)].word },
    ],
  });
  const current = rounds[flow.round];
  const item = current.items[Math.min(index, current.items.length - 1)];
  const sorted = current.items.slice(0, flow.won ? current.items.length : index);

  useEffect(() => setIndex(0), [flow.round]);

  const sort = (side: number, element: Element | null) => {
    if (flow.won) return;
    const basket = current.letters[side];
    const own = current.letters[item.side];
    if (side !== item.side) {
      // The basket's sound, then her word again: do they start the same?
      flow.miss({ key: `basket-${side}`, skill: own.phonemeId, say: async () => { await speakPhoneme(basket.phonemeId); await speakWord(item.word); } });
      return;
    }
    masterPhoneme(own.phonemeId);
    if (index < current.items.length - 1) {
      flow.step({ skill: own.phonemeId, at: element });
      setIndex((value) => value + 1);
    } else {
      flow.win({ skill: own.phonemeId, at: element, say: () => speakPhoneme(own.phonemeId) });
    }
  };

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!justify-end">
        <div className="mb-3 mt-auto flex items-end justify-center gap-2">
          <EleniCharacter pose={flow.mood} size="clamp(130px, 37vw, 220px)" />
          {!flow.won && (
            <motion.div key={item.word} initial={{ y: -180, rotate: -14, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 17 }} className="mb-7 h-[clamp(124px,36vw,190px)] w-[clamp(124px,36vw,190px)]">
              <Draggable
                label={`Hear ${item.word}`}
                className="h-full w-full p-[9%]"
                onTap={() => speakWord(item.word)}
                onHover={setOver}
                onDrop={(zone) => { if (zone?.startsWith('basket-')) sort(Number(zone.slice(7)), document.querySelector(`[data-drop="${zone}"]`)); }}
              >
                <WordCard word={item.word} size="fill" />
              </Draggable>
            </motion.div>
          )}
        </div>
      </Scene>
      <Tray className="!pt-9">
        <div className="grid grid-cols-2 gap-5">
          {current.letters.map((basket, side) => (
            <motion.button
              key={basket.letter}
              type="button"
              aria-label={basket.letter}
              data-drop={`basket-${side}`}
              disabled={flow.won}
              animate={{ scale: over === `basket-${side}` ? 1.08 : 1 }}
              onClick={(event) => sort(side, event.currentTarget)}
              className={`relative ${flow.wrongKey === `basket-${side}` ? 'shake' : ''}`}
            >
              <span className="absolute inset-x-0 top-[-22px] flex justify-center">
                {sorted.filter((entry) => entry.side === side).map((entry, i) => (
                  <motion.span key={entry.word} initial={{ y: -120, scale: 1.4 }} animate={{ y: 0, scale: 1, rotate: i ? 10 : -10 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="-mx-1"><WordCard word={entry.word} size={58} /></motion.span>
                ))}
              </span>
              <svg viewBox="0 0 180 130" className="relative block w-full" aria-hidden="true">
                <path d="M12 30 H168 L152 116 Q150 126 138 126 H42 Q30 126 28 116Z" fill={BASKETS[side].body} />
                <path d="M20 56 H160 M24 80 H156 M30 104 H150" stroke="rgba(0,0,0,0.13)" strokeWidth="8" />
                <rect x="4" y="20" width="172" height="20" rx="10" fill={BASKETS[side].rim} />
                <circle cx="90" cy="82" r="36" fill="#FFFDF8" />
              </svg>
              <span className="absolute inset-x-0 bottom-[14%] text-center font-display text-[clamp(3rem,14vw,4.6rem)] font-bold leading-none text-[var(--ink)]">{basket.letter}</span>
            </motion.button>
          ))}
        </div>
      </Tray>
    </GameShell>
  );
}
