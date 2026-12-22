'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { ElenisTurn, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { canShareSoundChoices } from '@/content/phonemeConflicts';
import { getPracticedPhonemes } from '@/content/progression';
import { getInitialSoundGroups, type ResolvedSoundGroup } from '@/content/registry';
import { buildChoiceSet, getBalancedAnswerIndex, shuffleSeeded } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const groupId = (group: ResolvedSoundGroup) => group.id;
const BUSH = ['#3E9B57', '#2F8A6B', '#5AAE4B', '#3B8F7A'];

interface Props { worldId: number; onComplete: () => void }

/** Photo safari: Eleni's album page has a letter, find who belongs on it. */
export default function SoundSafari({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const practiced = useMemo(() => getPracticedPhonemes(packs, taught), [packs, taught]);
  const groups = useMemo(() => getInitialSoundGroups(packs, practiced), [packs, practiced]);
  const session = useContentSession({ gameId: 'sound-safari', candidates: groups, count: 6, getId: groupId });
  const [rounds] = useState(() => session.items.map((group, index) => ({
    group,
    word: shuffleSeeded(group.words, `${session.seed}:${group.id}:target`)[0].text,
    choices: buildChoiceSet(group, groups, {
      count: 4,
      seed: `${session.seed}:${group.id}:choices`,
      answerIndex: getBalancedAnswerIndex(index, 4, session.seed),
      getId: groupId,
      canUseDistractor: (answer, distractor) => canShareSoundChoices(answer.phonemeId, distractor.phonemeId),
    }).map((choice) => (choice.id === group.id
      ? shuffleSeeded(group.words, `${session.seed}:${group.id}:target`)[0].text
      : shuffleSeeded(choice.words, `${session.seed}:${group.id}:${choice.id}`)[0].text)),
  })));
  const masterPhoneme = useGameStore((state) => state.masterPhoneme);

  const flow = useGameFlow({
    worldId, gameId: 'sound-safari', total: rounds.length, coins: 8,
    prompt: (round) => [{ say: 'Which picture starts with this sound?' }, { pause: 150 }, { phoneme: rounds[round].group.phonemeId }],
  });
  const { group, word: target, choices } = rounds[flow.round];

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene>
        <RoundEntrance id={flow.round} className="grid w-full max-w-[25rem] grid-cols-2 gap-x-5 gap-y-4">
          {choices.map((word, index) => {
            const isAnswer = word === target;
            const state = tileState(flow, word, isAnswer);
            return (
              <button
                key={word}
                type="button"
                aria-label={word}
                disabled={flow.won}
                onClick={(event) => {
                  if (isAnswer) {
                    masterPhoneme(group.phonemeId);
                    flow.win({ skill: group.phonemeId, at: event.currentTarget, say: async () => { await speakWord(word); await speakPhoneme(group.phonemeId); } });
                  } else {
                    flow.miss({ key: word, skill: group.phonemeId, say: async () => { await speakWord(word); await speakPhoneme(group.phonemeId); } });
                  }
                }}
                className={`relative aspect-[1/0.98] transition-opacity ${state === 'quiet' ? 'opacity-40' : ''} ${state === 'wrong' ? 'shake' : ''}`}
              >
                {/* Photo frame lands around the right animal. */}
                <motion.span
                  animate={state === 'right' ? { rotate: -5, scale: 1.08, backgroundColor: '#ffffff' } : { rotate: 0, scale: 1, backgroundColor: 'rgba(255,255,255,0)' }}
                  transition={{ type: 'spring', stiffness: 340, damping: 15, delay: state === 'right' ? 0.12 : 0 }}
                  className={`absolute inset-0 z-[2] rounded-xl p-[9%] pb-[20%] ${state === 'right' ? 'shadow-[0_12px_24px_rgba(0,0,0,0.35)]' : ''}`}
                >
                  <WordCard word={word} size="fill" />
                </motion.span>
                <svg viewBox="0 0 160 66" aria-hidden="true" className={`absolute bottom-[-4%] left-[-3%] z-[3] w-[106%] transition-opacity ${state === 'right' ? 'opacity-0' : ''}`}>
                  <path d="M4 66 C-4 38 20 24 34 38 C38 16 66 14 74 36 C86 14 116 20 118 40 C136 24 164 40 156 66Z" fill={BUSH[index]} />
                  <path d="M26 52 q8 -8 16 0 M70 54 q8 -8 16 0 M112 54 q8 -8 16 0" stroke="rgba(255,255,255,0.4)" strokeWidth="4" fill="none" strokeLinecap="round" />
                </svg>
              </button>
            );
          })}
        </RoundEntrance>
      </Scene>
      <Tray className="!pb-0 !pt-3">
        <ElenisTurn mood={flow.mood} size="clamp(140px, 38vw, 220px)">
          <button type="button" aria-label={`Hear the letter ${group.letter}`} onClick={() => { flow.cancel(); void speakPhoneme(group.phonemeId); }} className="flex items-center gap-3">
            <span className="font-display text-[clamp(4.4rem,20vw,6.6rem)] font-bold leading-[0.9] text-[var(--accent)]">{group.letter}</span>
            <SpeakerIcon size={36} className="text-[var(--ink)]/60" />
          </button>
        </ElenisTurn>
      </Tray>
      <AnimatePresence>
        {flow.won && <motion.div key={`flash-${flow.round}`} aria-hidden="true" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.45 }} className="pointer-events-none fixed inset-0 z-40 bg-white" />}
      </AnimatePresence>
    </GameShell>
  );
}
