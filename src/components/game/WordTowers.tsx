'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import Draggable from '@/components/game/kit/Draggable';
import { RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { canShareSoundChoices } from '@/content/phonemeConflicts';
import { isWorld4RoundDecodable, WORLD_4_FAMILY_ROUNDS } from '@/content/world4Content';
import { buildChoiceSet, getBalancedAnswerIndex } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const familyRoundId = (candidate: (typeof WORLD_4_FAMILY_ROUNDS)[number]) => `${candidate.pattern}:${candidate.member}`;
const letterId = (letter: string) => letter;
const ONSETS = ['s', 't', 'p', 'n', 'l', 'b', 'c', 'd', 'f', 'g', 'h', 'j', 'm', 'r', 'v'];
const STONE = ['#E9DDC8', '#D9C9AE', '#E3D2BA'];

interface Props { worldId: number; onComplete: () => void }

/** The end of the word stays put; the first sound decides which word it is. */
export default function WordTowers({ worldId, onComplete }: Props) {
  const taught = useGameStore((state) => state.taughtPhonemes);
  const masterWord = useGameStore((state) => state.masterWord);
  const taughtSet = useMemo(() => new Set(taught), [taught]);
  const candidates = useMemo(() => WORLD_4_FAMILY_ROUNDS.filter((candidate) =>
    isWorld4RoundDecodable(candidate, taughtSet)), [taughtSet]);
  const session = useContentSession({ gameId: 'word-towers', candidates, count: 6, getId: familyRoundId });
  const [rounds] = useState(() => {
    // Families sit together so she can feel the ending stay the same.
    const ordered = [...session.items].sort((a, b) => a.pattern.localeCompare(b.pattern));
    const letters = ONSETS.filter((letter) => taughtSet.has(letter) || (letter === 'c' && taughtSet.has('k')));
    return ordered.map((item, index) => {
      const rime = item.pattern.slice(1);
      const onset = item.member.slice(0, item.member.length - rime.length);
      return {
        word: item.member, rime, onset,
        choices: buildChoiceSet(onset, [...new Set([onset, ...letters])], {
          count: 4,
          seed: `${session.seed}:${item.member}:onsets`,
          answerIndex: getBalancedAnswerIndex(index, 4, session.seed),
          getId: letterId,
          canUseDistractor: (answer, distractor) => canShareSoundChoices(answer, distractor),
        }),
      };
    });
  });
  const [over, setOver] = useState(false);

  const flow = useGameFlow({
    worldId, gameId: 'word-towers', total: rounds.length, coins: 10,
    prompt: (round) => (round === 0 ? [{ clip: 'word-towers-intro' }, { pause: 200 }, { say: rounds[0].word }] : [{ say: 'What word is this?' }]),
  });
  const { word, rime, onset, choices } = rounds[flow.round];
  const built = rounds.slice(0, flow.round);

  const choose = (letter: string, element: Element | null) => {
    if (letter === onset) {
      masterWord(word);
      flow.win({ skill: word, at: element, say: async () => { await speakPhoneme(onset); await speakWord(word); } });
    } else {
      flow.miss({ key: letter, skill: word, say: async () => { await speakPhoneme(letter); await speakWord(word); } });
    }
  };

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.word)} onBack={onComplete}>
      <Scene className="!justify-end">
        <div className="flex w-full items-end justify-center gap-3">
          <div className="flex flex-1 flex-col items-center">
            <RoundEntrance id={flow.round} className="bubble grid h-[clamp(104px,30vw,160px)] w-[clamp(104px,30vw,160px)] place-items-center p-3">
              <WordCard word={word} size="fill" />
            </RoundEntrance>
            <EleniCharacter pose={flow.mood} size="clamp(120px, 34vw, 210px)" className="-mb-1 mt-2" />
          </div>

          {/* The tower. Her newest word is the block on top. */}
          <div className="flex w-[54%] max-w-[17rem] flex-col items-center">
            <svg viewBox="0 0 60 44" aria-hidden="true" className="-mb-1 h-11 w-14"><path d="M12 2 V44" stroke="#7A4A22" strokeWidth="5" strokeLinecap="round" /><path className="flag" d="M14 4 L54 15 L14 27Z" fill="var(--accent)" /></svg>
            <div aria-hidden="true" className="flex w-full justify-between px-[1%]">{[0, 1, 2, 3].map((i) => <span key={i} className="h-5 w-[19%] rounded-t-md bg-[#E9DDC8]" />)}</div>
            <motion.div
              key={flow.round}
              initial={{ y: -90, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 15 }}
              className="flex w-full items-center justify-center gap-2 rounded-md border-b-[7px] border-[#BBA682] bg-[#F4EAD8] px-2 py-3"
            >
              <span
                data-drop={flow.won ? undefined : 'onset'}
                className={`grid h-[clamp(62px,18vw,86px)] w-[clamp(56px,16vw,78px)] place-items-center rounded-2xl font-display text-[clamp(2.7rem,12vw,4rem)] font-bold leading-none ${flow.won ? 'bg-white text-[var(--accent)]' : over ? 'scale-110 border-4 border-dashed border-[var(--accent)] bg-white' : 'border-4 border-dashed border-[#BBA682] bg-white/60'}`}
              >
                {flow.won && <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 460, damping: 14 }}>{onset}</motion.span>}
              </span>
              <span className="font-display text-[clamp(2.7rem,12vw,4rem)] font-bold leading-none text-[var(--ink)]">{rime}</span>
            </motion.div>
            <div className="flex max-h-[24vh] w-full flex-col overflow-hidden">
              <AnimatePresence initial={false}>
                {[...built].reverse().map((entry, index) => (
                  <motion.div key={entry.word} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full border-b-[5px] border-[#BBA682] py-1 text-center font-display text-2xl font-bold text-[var(--ink)]/80" style={{ background: STONE[index % 3] }}>
                    {entry.word}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <div aria-hidden="true" className="h-8 w-full bg-[repeating-linear-gradient(90deg,#CDB994_0_38px,#BBA682_38px_41px)]" />
          </div>
        </div>
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="mx-auto grid max-w-lg grid-cols-4 gap-3">
          {choices.map((letter) => (
            <Draggable
              key={letter}
              label={letter}
              disabled={flow.won}
              state={tileState(flow, letter, letter === onset)}
              className="aspect-[5/6] w-full"
              onHover={(zone) => setOver(zone === 'onset')}
              onTap={(element) => choose(letter, element)}
              onDrop={(zone, element) => { if (zone === 'onset') choose(letter, element); }}
            >
              <span className="font-display text-[clamp(2.5rem,12vw,4rem)] font-bold leading-none">{letter}</span>
            </Draggable>
          ))}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
