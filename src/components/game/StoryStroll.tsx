'use client';

import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { PictureTile, RoundEntrance, Scene, Tray } from '@/components/game/kit/parts';
import SentenceReader, { ReadItButton } from '@/components/game/kit/SentenceReader';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import GameShell from '@/components/ui/GameShell';
import { getStories } from '@/content/registry';
import type { StoryRound } from '@/content/types';
import { buildChoiceSet, getBalancedAnswerIndex } from '@/lib/roundSelector';
import { speak, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';

const storyId = (story: StoryRound) => story.id;
const textId = (text: string) => text;

interface Props { worldId: number; onComplete: () => void }

/** A walk along the boardwalk: each signpost is a sentence to read. */
export default function StoryStroll({ worldId, onComplete }: Props) {
  const packs = useGameStore((state) => state.enabledContentPackIds);
  const storyPool = useMemo(() => getStories(packs), [packs]);
  const session = useContentSession({ gameId: 'story-stroll', candidates: storyPool, count: 6, getId: storyId });
  const rounds = useMemo(() => session.items.map((story, index) => ({
    ...story,
    choices: buildChoiceSet(story.correct, story.options, {
      count: story.options.length,
      seed: `${session.seed}:${story.id}:choices`,
      answerIndex: getBalancedAnswerIndex(index, story.options.length, session.seed),
      getId: textId,
    }),
  })), [session]);
  const [asked, setAsked] = useState(-1);
  const [readThrough, setReadThrough] = useState(-1);
  const flow = useGameFlow({
    worldId, gameId: 'story-stroll', total: rounds.length, coins: 12, promptKey: asked,
    prompt: (round) => [{ say: asked === round ? rounds[round].question : 'Read the sentence!' }],
  });
  const current = rounds[flow.round];
  const step = flow.won ? flow.round + 1 : flow.round;

  return (
    <GameShell {...flow.shell} words={rounds.map((round) => round.correct)} onBack={onComplete}>
      <Scene className="!justify-end !px-0">
        <RoundEntrance id={flow.round} className="relative z-10 mb-[-10px] mt-auto w-[92%] max-w-xl">
          <div className="rounded-[1.5rem] border-[9px] border-[#8B5A2B] bg-[#FFF8E3] px-3 py-6 shadow-[0_14px_24px_rgba(0,0,0,0.3)]">
            <SentenceReader sentence={current.text} onReadThrough={() => setReadThrough(flow.round)} />
          </div>
          <div aria-hidden="true" className="mx-auto flex w-[62%] justify-between">
            <span className="h-24 w-5 rounded-b bg-[#7A4C22]" /><span className="h-24 w-5 rounded-b bg-[#7A4C22]" />
          </div>
        </RoundEntrance>
        {/* The boardwalk. She takes one stretch of it with every story. */}
        <div className="relative w-full">
          <motion.div
            className="relative z-20 w-fit"
            initial={false}
            animate={{ left: `${(step / Math.max(1, rounds.length)) * 62}%`, y: flow.won ? [0, -14, 0, -12, 0] : 0 }}
            transition={{ duration: 0.95, ease: 'easeInOut' }}
          >
            <EleniCharacter pose={flow.mood} size="clamp(120px, 34vw, 200px)" className="-mb-3" />
          </motion.div>
          <div aria-hidden="true" className="h-9 w-full border-t-[7px] border-[#E0B071] bg-[repeating-linear-gradient(90deg,#C48A4A_0_44px,#8B5A2B_44px_48px)]" />
        </div>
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
                data-testid="story-picture-choice"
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
