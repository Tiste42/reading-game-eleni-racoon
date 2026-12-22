'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { ElenisTurn, LetterTile, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import LetterTracer from '@/components/game/kit/LetterTracer';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { canShareSoundChoices } from '@/content/phonemeConflicts';
import { getPracticedPhonemes } from '@/content/progression';
import { getInitialSoundGroups } from '@/content/registry';
import { buildChoiceSet, getBalancedAnswerIndex } from '@/lib/roundSelector';
import { speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

interface PictureRound { id: string; word: string; letter: string; phonemeId: string }
const pictureId = (picture: PictureRound) => picture.id;
const letterId = (letter: string) => letter;

interface Props { worldId: number; onComplete: () => void }

/** Work out the first letter, then write it with a finger while it sounds. */
export default function LetterTrace({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const taught = useGameStore((state) => state.taughtPhonemes);
  const practiced = useMemo(() => getPracticedPhonemes(packs, taught), [packs, taught]);
  const groups = useMemo(() => getInitialSoundGroups(packs, practiced), [packs, practiced]);
  const pictures = useMemo<PictureRound[]>(() => groups.flatMap((group) => group.words.map((word) => ({
    id: `${group.id}:${word.id}`, word: word.text, letter: group.letter, phonemeId: group.phonemeId,
  }))), [groups]);
  const session = useContentSession({ gameId: 'letter-trace', candidates: pictures, count: 6, getId: pictureId });
  const rounds = session.items;
  const phonemeByLetter = useMemo(() => new Map(groups.map((group) => [group.letter, group.phonemeId])), [groups]);
  const [choicesByRound] = useState(() => rounds.map((current, index) => buildChoiceSet(current.letter, [...phonemeByLetter.keys()], {
    count: 3,
    seed: `${session.seed}:${current.id}:choices`,
    answerIndex: getBalancedAnswerIndex(index, 3, session.seed),
    getId: letterId,
    canUseDistractor: (answer, distractor) => canShareSoundChoices(phonemeByLetter.get(answer) || answer, phonemeByLetter.get(distractor) || distractor),
  })));
  const masterPhoneme = useGameStore((state) => state.masterPhoneme);
  const [writing, setWriting] = useState(-1);

  const flow = useGameFlow({
    worldId, gameId: 'letter-trace', total: rounds.length, coins: 8,
    prompt: (round) => [{ say: 'What letter does it start with?' }, { pause: 120 }, { say: rounds[round].word }],
  });
  const current = rounds[flow.round];
  const tracing = writing === flow.round;

  return (
    <GameShell {...flow.shell} onBack={onComplete}>
      <Scene className="!justify-end">
        {tracing ? (
          <motion.div key={`trace-${flow.round}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="bubble my-auto px-4 pb-4 pt-3">
            <LetterTracer
              letter={current.letter}
              phonemeId={current.phonemeId}
              onDone={() => {
                masterPhoneme(current.phonemeId);
                flow.win({ skill: current.phonemeId, say: async () => { await speakPhoneme(current.phonemeId); await speakWord(current.word); } });
              }}
            />
          </motion.div>
        ) : (
          <p data-testid="letter-trace-prompt" className="mb-auto mt-5 rounded-full bg-[var(--tray)]/85 px-5 py-2 text-center font-display text-lg font-semibold text-white">What letter does it start with?</p>
        )}
        <ElenisTurn mood={flow.mood} size={tracing ? 'clamp(92px, 25vw, 150px)' : 'clamp(150px, 42vw, 240px)'} className="!mt-0">
          <button type="button" aria-label={`Hear ${current.word}`} onClick={() => { flow.cancel(); void speakWord(current.word); }} className={`grid place-items-center transition-all ${tracing ? 'h-[84px] w-[84px]' : 'h-[clamp(120px,34vw,190px)] w-[clamp(120px,34vw,190px)]'}`}>
            <WordCard word={current.word} size="fill" />
          </button>
        </ElenisTurn>
      </Scene>
      <Tray>
        <RoundEntrance id={flow.round} className="mx-auto grid max-w-md grid-cols-3 gap-4">
          {choicesByRound[flow.round].map((letter) => {
            const isAnswer = letter === current.letter;
            return (
              <LetterTile
                key={letter}
                letter={letter}
                className="w-full"
                state={tracing ? (isAnswer ? 'right' : 'quiet') : tileState(flow, letter, isAnswer)}
                disabled={flow.won || tracing}
                onClick={(event) => {
                  if (isAnswer) {
                    flow.step({ at: event.currentTarget });
                    void speakPhoneme(current.phonemeId);
                    setWriting(flow.round);
                  } else {
                    flow.miss({ key: letter, skill: current.phonemeId, say: async () => {
                      await speakPhoneme(phonemeByLetter.get(letter) || letter);
                      await speakWord(current.word);
                    } });
                  }
                }}
              />
            );
          })}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
