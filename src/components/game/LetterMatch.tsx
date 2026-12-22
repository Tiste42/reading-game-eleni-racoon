'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import Draggable from '@/components/game/kit/Draggable';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { canShareSoundChoices } from '@/content/phonemeConflicts';
import { canSharePictureChoices } from '@/content/pictureConflicts';
import { getPracticedPhonemes } from '@/content/progression';
import { getInitialSoundGroups, type ResolvedSoundGroup } from '@/content/registry';
import { shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const groupId = (group: ResolvedSoundGroup) => group.id;

interface Props { worldId: number; onComplete: () => void }

/**
 * Letters to their pictures. Two extra pictures belong to no letter, so the last
 * match still has to be worked out instead of being the only one left.
 */
export default function LetterMatch({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const practiced = useMemo(() => getPracticedPhonemes(packs, taught), [packs, taught]);
  const groups = useMemo(() => getInitialSoundGroups(packs, practiced), [packs, practiced]);
  const clear = useMemo(() => groups.filter((group) => group.phonemeId !== 'k'), [groups]);
  const session = useContentSession({ gameId: 'letter-match', candidates: clear, count: 6, getId: groupId });
  const [rounds] = useState(() => [0, 3].map((start) => {
    const pairs = session.items.slice(start, start + 3).map((group) => ({
      letter: group.letter, phonemeId: group.phonemeId, word: shuffleSeeded(group.words, `${session.seed}:${group.id}:word`)[0].text,
    }));
    const extras: string[] = [];
    for (const group of shuffleSeeded(clear, `${session.seed}:extras:${start}`)) {
      if (extras.length === 2) break;
      const word = shuffleSeeded(group.words, `${session.seed}:${group.id}:extra`)[0]?.text;
      if (!word || !pairs.every((pair) => pair.letter !== group.letter && canShareSoundChoices(pair.phonemeId, group.phonemeId))) continue;
      if ([...pairs.map((pair) => pair.word), ...extras].every((other) => other !== word && canSharePictureChoices(other, word))) extras.push(word);
    }
    return {
      pairs,
      letters: shuffleSeeded(pairs, `${session.seed}:letters:${start}`),
      pictures: shuffleSeeded([...pairs.map((pair) => pair.word), ...extras], `${session.seed}:pictures:${start}`),
    };
  }).filter((round) => round.pairs.length > 0));
  const masterPhoneme = useGameStore((state) => state.masterPhoneme);
  const [matched, setMatched] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  const flow = useGameFlow({
    worldId, gameId: 'letter-match', total: rounds.length, coins: 8,
    prompt: [{ say: 'Match each letter to its picture! Tap a letter, then tap the picture that starts with it!' }],
  });
  const current = rounds[flow.round];

  useEffect(() => { setMatched([]); setSelected(null); }, [flow.round]);

  const tryMatch = (letter: string, word: string, element: Element | null) => {
    const pair = current.pairs.find((entry) => entry.letter === letter);
    if (!pair || flow.won || matched.includes(letter)) return;
    setSelected(null);
    if (pair.word !== word) {
      flow.miss({ key: word, skill: pair.phonemeId, say: async () => { await speakWord(word); await speakPhoneme(pair.phonemeId); } });
      return;
    }
    const next = [...matched, letter];
    setMatched(next);
    masterPhoneme(pair.phonemeId);
    if (next.length < current.pairs.length) {
      flow.step({ skill: pair.phonemeId, at: element });
      void speakWord(word);
    } else {
      flow.win({ skill: pair.phonemeId, at: element, say: () => speakWord(word) });
    }
  };

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!px-3">
        <RoundEntrance id={flow.round} className="flex w-full max-w-lg flex-wrap justify-center gap-x-3 gap-y-6">
          {current.pictures.map((word) => {
            const pair = current.pairs.find((entry) => entry.word === word);
            const done = !!pair && matched.includes(pair.letter);
            return (
              <button
                key={word}
                type="button"
                aria-label={word}
                data-drop={done ? undefined : `picture:${word}`}
                data-state={flow.wrongKey === word ? 'wrong' : done ? 'right' : over === word ? 'held' : 'idle'}
                disabled={flow.won || done}
                onClick={(event) => { if (selected) tryMatch(selected, word, event.currentTarget); else void speakWord(word); }}
                className="tile aspect-square w-[30%] p-[3%]"
              >
                <WordCard word={word} size="fill" />
                <span aria-hidden="true" className={`absolute -bottom-4 grid h-10 w-10 place-items-center rounded-full border-4 border-white font-display text-2xl font-bold leading-none ${done ? 'bg-[#2BBD62] text-white' : 'bg-[#E6DDF8] text-transparent'}`}>
                  {done && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 14 }}>{pair.letter}</motion.span>}
                </span>
              </button>
            );
          })}
        </RoundEntrance>
      </Scene>
      <Tray className="!pt-4">
        <div className="flex items-end gap-3">
          <EleniCharacter pose={flow.mood} size="clamp(92px, 25vw, 150px)" />
          <div className="grid flex-1 grid-cols-3 gap-3">
            {current.letters.map((pair) => {
              const gone = matched.includes(pair.letter);
              return (
                <Draggable
                  key={pair.letter}
                  label={pair.letter}
                  disabled={flow.won || gone}
                  state={selected === pair.letter ? 'held' : 'idle'}
                  className={`aspect-[5/6] w-full ${gone ? 'invisible' : ''}`}
                  onTap={() => { setSelected(pair.letter); flow.cancel(); void speakPhoneme(pair.phonemeId); }}
                  onHover={(zone) => setOver(zone?.startsWith('picture:') ? zone.slice(8) : null)}
                  onDrop={(zone, element) => {
                    if (zone?.startsWith('picture:')) tryMatch(pair.letter, zone.slice(8), document.querySelector(`[data-drop="${zone}"]`) ?? element);
                  }}
                >
                  <span className="font-display text-[clamp(2.7rem,12vw,4rem)] font-bold leading-none">{pair.letter}</span>
                </Draggable>
              );
            })}
          </div>
        </div>
      </Tray>
    </GameShell>
  );
}
