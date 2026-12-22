'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { PictureTile, RoundEntrance, Scene, Tile, Tray } from '@/components/game/kit/parts';
import { rhymePrompt } from '@/components/game/kit/rhymePrompt';
import { tileState, useGameFlow } from '@/components/game/kit/useGameFlow';
import { SpeakerIcon } from '@/components/ui/Icons';
import GameShell from '@/components/ui/GameShell';
import WordCard from '@/components/ui/WordCard';
import { WORLD_1_BOSS_CHALLENGES } from '@/content/bossContent';
import { WORLD_5_BOSS_SENTENCES, WORLD_6_BOSS_SENTENCES } from '@/content/connectedText';
import { canShareSoundChoices } from '@/content/phonemeConflicts';
import { canSharePictureChoices } from '@/content/pictureConflicts';
import { getPracticedPhonemes } from '@/content/progression';
import { getInitialSoundGroups, getWordsForActivity } from '@/content/registry';
import { isWorld4PictureRoundSafe, isWorld4RoundDecodable, WORLD_4_PICTURE_ROUNDS } from '@/content/world4Content';
import { WORLDS } from '@/lib/constants';
import { buildAssessmentChoiceSet } from '@/lib/roundSelector';
import { speak, speakPhoneme, speakWord } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useContentSession } from '@/lib/useContentSession';
import type { SpeechPart } from '@/lib/useGameSpeech';

interface BossChallenge {
  type: 'picture-match' | 'word-read' | 'sentence';
  prompt: string;
  question?: string;
  icon: string;
  correct: string;
  options: string[];
  phonemeId?: string;
  contentId?: string;
}

const BOSS_DATA: Record<number, { name: string; challenges: BossChallenge[] }> = {
  1: { name: 'Fiesta Finale', challenges: WORLD_1_BOSS_CHALLENGES },
  2: { name: 'The Garden Party', challenges: [
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'snake', options: ['snake', 'tiger', 'egg'], phonemeId: 's' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'tiger', options: ['ant', 'tiger', 'lemon'], phonemeId: 't' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'apple', options: ['nut', 'apple', 'egg'], phonemeId: 'a' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'penguin', options: ['iguana', 'penguin', 'snake'], phonemeId: 'p' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'nut', options: ['nut', 'lemon', 'apple'], phonemeId: 'n' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'egg', options: ['egg', 'tiger', 'snake'], phonemeId: 'e' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'lemon', options: ['iguana', 'nut', 'lemon'], phonemeId: 'l' },
    { type: 'picture-match', prompt: 'Which picture starts with this sound?', icon: '', correct: 'iguana', options: ['iguana', 'penguin', 'apple'], phonemeId: 'i' },
  ]},
  3: { name: 'The Regatta', challenges: [
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'sat', options: ['sat', 'pin', 'net'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'pin', options: ['tap', 'pin', 'let'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'net', options: ['net', 'pet', 'sat'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'tap', options: ['sip', 'nap', 'tap'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'pet', options: ['pet', 'ten', 'tip'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'let', options: ['tin', 'let', 'pan'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'sip', options: ['sip', 'set', 'nap'] },
    { type: 'word-read', prompt: 'What word is this?', icon: '', correct: 'ten', options: ['pen', 'ten', 'sit'] },
  ]},
  4: { name: "Dragon's Library", challenges: [
    { type: 'word-read', prompt: 'Read the word:', icon: '', correct: 'pan', options: ['pan', 'pen', 'pin'] },
    { type: 'word-read', prompt: 'Read the word:', icon: '', correct: 'pen', options: ['pen', 'pan', 'pin'] },
    { type: 'word-read', prompt: 'Read the word:', icon: '', correct: 'pin', options: ['pin', 'pan', 'pen'] },
    { type: 'word-read', prompt: 'Read the word:', icon: '', correct: 'ten', options: ['ten', 'pen', 'net'] },
    { type: 'word-read', prompt: 'Read the word:', icon: '', correct: 'net', options: ['net', 'ten', 'pen'] },
    { type: 'word-read', prompt: 'Read the word:', icon: '', correct: 'lip', options: ['lip', 'net', 'pan'] },
  ]},
  5: { name: 'Atlas Mountain Riddle', challenges: WORLD_5_BOSS_SENTENCES.map((round) => ({
    type: 'sentence', prompt: round.prompt, question: round.question, icon: '', correct: round.correct, options: round.options,
  })) },
  6: { name: 'The Sunset Story', challenges: WORLD_6_BOSS_SENTENCES.map((round) => ({
    type: 'sentence', prompt: round.prompt, question: round.question, icon: '', correct: round.correct, options: round.options,
  })) },
};

const optionId = (option: string) => option;
const challengeId = (challenge: BossChallenge) => challenge.contentId || `${challenge.type}:${challenge.prompt}:${challenge.correct}`;

/** The picture a World 1 question is about: "rhymes with cat", "banana has...". */
const subjectOf = (challenge: BossChallenge) =>
  challenge.prompt.match(/rhymes with (\w+)/)?.[1] ?? challenge.prompt.match(/"(\w+)"/)?.[1];
const isCount = (option: string) => /^\d+$/.test(option);

function askFor(current: BossChallenge): SpeechPart[] {
  if (current.phonemeId) return [{ say: 'Which picture starts with this sound?' }, { pause: 250 }, { phoneme: current.phonemeId }];
  // Assessment prompts never pronounce a written target or an answer option.
  if (current.type === 'word-read') return [{ say: 'What word is this?' }];
  if (current.type === 'sentence') return [{ say: 'Read the sentence!' }, { pause: 2600 }, { say: current.question ?? '' }];
  const subject = subjectOf(current);
  if (!subject) return [{ say: current.prompt }];
  return isCount(current.correct)
    ? [{ say: 'How many beats does this word have? Clap for each beat!' }, { pause: 150 }, { say: subject }]
    : rhymePrompt(subject, current.options);
}

interface Props {
  worldId: number;
  onComplete: () => void;
}

/** The world's friend is waiting in the clouds. Each answer brings them closer. */
export default function BossLevel({ worldId, onComplete }: Props) {
  const boss = BOSS_DATA[worldId];
  const world = WORLDS.find((w) => w.id === worldId);
  const enabledContentPackIds = useGameStore((state) => state.enabledContentPackIds);
  const taughtPhonemes = useGameStore((state) => state.taughtPhonemes);
  const practicedPhonemes = useMemo(
    () => getPracticedPhonemes(enabledContentPackIds, taughtPhonemes),
    [enabledContentPackIds, taughtPhonemes],
  );
  const taughtPhonemeSet = useMemo(() => new Set(taughtPhonemes), [taughtPhonemes]);
  const earlyChallenges = useMemo(() => {
    if (worldId === 2) {
      const groups = getInitialSoundGroups(enabledContentPackIds, practicedPhonemes);
      return groups.map((group): BossChallenge => ({
        type: 'picture-match',
        prompt: 'Which picture starts with this sound?',
        icon: '',
        phonemeId: group.phonemeId,
        contentId: group.id,
        correct: group.words[0].text,
        options: groups
          .filter((candidate) => canShareSoundChoices(group.phonemeId, candidate.phonemeId))
          .map((candidate) => candidate.words[0]?.text)
          .filter(Boolean),
      }));
    }
    if (worldId === 4) {
      return WORLD_4_PICTURE_ROUNDS
        .filter((round) => isWorld4PictureRoundSafe(round) && isWorld4RoundDecodable(round, taughtPhonemeSet))
        .map((wordRound): BossChallenge => ({
          type: 'word-read',
          prompt: 'What word is this?',
          icon: '',
          contentId: `world4:${wordRound.word}`,
          correct: wordRound.word,
          options: [wordRound.word, ...wordRound.distractors],
        }));
    }
    if (worldId === 3) {
      const words = getWordsForActivity(
        enabledContentPackIds,
        'blend-to-picture',
        practicedPhonemes,
      );
      const optionWords = words.map((word) => word.text);
      return words.map((word): BossChallenge => ({
        type: 'word-read',
        prompt: 'What word is this?',
        icon: '',
        contentId: word.id,
        correct: word.text,
        options: optionWords,
      }));
    }
    return boss.challenges;
  }, [boss.challenges, enabledContentPackIds, practicedPhonemes, taughtPhonemeSet, worldId]);
  const session = useContentSession({
    gameId: `boss-${worldId}`,
    historyKey: worldId === 3 ? 'world3-blending-words' : `boss-${worldId}`,
    candidates: earlyChallenges,
    count: 6,
    getId: challengeId,
  });
  const challenges = session.items;

  const friend = world?.reward.companion ?? 'parrot';
  const flow = useGameFlow({
    worldId, gameId: `boss-${worldId}`, total: challenges.length, coins: 20, skipSave: true,
    prompt: (round) => askFor(challenges[round]),
    onFinish: () => {
      const store = useGameStore.getState();
      store.completeBoss(worldId);
      store.addPassportStamp(worldId);
      store.addCoins(20);
      if (world?.reward.companion) store.addCompanion(world.reward.companion);
      if (world?.reward.costume) store.addCostume(world.reward.costume);
    },
  });
  const { round } = flow;
  const current = challenges[round];
  const options = useMemo(() => buildAssessmentChoiceSet(current.correct, current.options, {
    count: 3,
    round,
    seed: session.seed,
    getId: optionId,
    canUseDistractor: (answer, distractor) => canSharePictureChoices(answer, distractor),
  }), [current, round, session.seed]);
  const subject = current.type === 'picture-match' && !current.phonemeId ? subjectOf(current) : undefined;
  const found = (flow.won ? round + 1 : round) / Math.max(1, challenges.length);

  const answer = (option: string, element: Element) => {
    if (option === current.correct) {
      flow.win({ at: element, say: () => (isCount(option) ? speak(option) : speakWord(option)) });
    } else {
      flow.miss({ key: option, say: async () => { if (current.phonemeId) await speakPhoneme(current.phonemeId); } });
    }
  };

  return (
    <GameShell {...flow.shell} companion={friend} onBack={onComplete}>
      <Scene className="!justify-end">
        {/* A new friend steps out of the shadows, a little more each round. */}
        <div className="relative my-auto grid h-[min(30vh,15rem)] w-[min(62vw,15rem)] place-items-center" aria-hidden="true">
          <span className="sunburst absolute -inset-8 rounded-full opacity-50" />
          <span className="absolute inset-0 rounded-full border-[8px] border-[var(--glow)] bg-white/35" />
          <img src={`/images/art/companions/companion-${friend}.webp`} alt="" className="absolute h-[84%] w-[84%] object-contain opacity-50 brightness-0" />
          <motion.img
            src={`/images/art/companions/companion-${friend}.webp`}
            alt=""
            initial={false}
            animate={{ clipPath: `inset(${(1 - found) * 100}% 0% 0% 0%)`, scale: flow.won ? [1, 1.12, 1] : 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="absolute h-[84%] w-[84%] object-contain"
          />
        </div>
        <div className="flex w-full items-end justify-center gap-3">
          <EleniCharacter pose={flow.mood} size="clamp(112px, 31vw, 200px)" className="-mb-2 shrink-0" />
          <RoundEntrance id={round} className="mb-5 min-w-0">
            <div className="bubble bubble-left grid min-h-[6.5rem] min-w-[7.5rem] place-items-center px-5 py-4 text-center">
              {current.type === 'word-read' ? (
                <span className="font-display text-6xl font-bold lowercase leading-none text-[var(--ink)] sm:text-8xl">{current.correct}</span>
              ) : current.type === 'sentence' ? (
                <div>
                  <p className="font-display text-[clamp(1.6rem,7vw,2.6rem)] font-semibold leading-tight text-[var(--ink)]">{current.prompt}</p>
                  <p data-testid="boss-question" className="mt-2 font-display text-lg font-medium text-[var(--accent)]">{current.question}</p>
                </div>
              ) : subject ? (
                <span className="block h-[clamp(92px,26vw,140px)] w-[clamp(92px,26vw,140px)]"><WordCard word={subject} size="fill" /></span>
              ) : (
                <button type="button" aria-label="Hear the sound" onClick={() => { flow.cancel(); if (current.phonemeId) void speakPhoneme(current.phonemeId); }} className="text-[var(--accent)]"><SpeakerIcon size={66} /></button>
              )}
            </div>
          </RoundEntrance>
        </div>
      </Scene>
      <Tray>
        <h2 className="sr-only">{boss.name}</h2>
        <RoundEntrance id={round} className="grid grid-cols-3 gap-3">
          {options.map((option) => {
            const state = tileState(flow, option, option === current.correct);
            return isCount(option) ? (
              <Tile key={option} data-testid="boss-answer-choice" aria-label={option} state={state} disabled={flow.won} onClick={(event) => answer(option, event.currentTarget)} className="aspect-square w-full flex-col gap-2">
                <span className="font-display text-6xl font-bold leading-none">{option}</span>
                <span className="flex gap-1.5">{Array.from({ length: Number(option) }, (_, i) => <span key={i} className="h-4 w-4 rounded-full bg-[var(--accent)]" />)}</span>
              </Tile>
            ) : (
              <PictureTile key={option} word={option} data-testid="boss-answer-choice" state={state} disabled={flow.won} onClick={(event) => answer(option, event.currentTarget)} />
            );
          })}
        </RoundEntrance>
      </Tray>
    </GameShell>
  );
}
