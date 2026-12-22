'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { burstAt } from '@/components/fx/fx';
import type { EleniPose } from '@/components/eleni/EleniCharacter';
import { playSoundEffect } from '@/lib/audio';
import { speakClip, speakFeedback } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useComposedSpeech, type SpeechPart } from '@/lib/useGameSpeech';
import { useWorldContext } from '@/lib/WorldContext';
import { themeFor } from '@/lib/worldTheme';

/** Audio is a bonus, never a gate: a win moves on after at most this long. */
const WIN_MAX_MS = 2300;
const WIN_MIN_MS = 1050;
const WRONG_SHAKE_MS = 520;
const IDLE_REPLAY_MS = 20_000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface FlowOptions {
  worldId: number;
  gameId: string;
  total: number;
  coins?: number;
  /** What Eleni says when the round (or step) opens. Full directions once, short after. */
  prompt: SpeechPart[] | ((round: number) => SpeechPart[]);
  /** Changing this within a round speaks the prompt again (e.g. a second step). */
  promptKey?: string | number;
  /** Runs once when the last round is solved, before the celebration. */
  onFinish?: () => void;
  /** Bosses save their own completion. */
  skipSave?: boolean;
}

interface WinOptions {
  /** Said straight after the chime, usually the word itself. */
  say?: () => Promise<unknown>;
  /** Tracked skill ids for the parent dashboard. */
  skill?: string | string[];
  at?: Element | null;
}

interface MissOptions {
  key: string;
  skill?: string | string[];
  /** Model her own choice or repeat the question. Never the answer. */
  say?: () => Promise<unknown>;
}

const asList = (value?: string | string[]) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);

/**
 * One rhythm for every game: ask, answer, react, move on. Keeps pacing, saving,
 * streaks and Eleni's mood identical everywhere, and never blocks on audio.
 */
export function useGameFlow({
  worldId, gameId, total, coins = 10, prompt, promptKey = '', onFinish, skipSave = false,
}: FlowOptions) {
  const world = useWorldContext();
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(false);
  const [done, setDone] = useState(false);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [mood, setMood] = useState<EleniPose>('standing');
  const lock = useRef(false);
  const alive = useRef(true);
  const streak = useRef(0);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  const { replay, cancel, activeOption } = useComposedSpeech(
    done ? [] : typeof prompt === 'function' ? prompt(round) : prompt,
    [round, promptKey, done],
  );

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  // If she drifts off, ask the question once more. It is the same question,
  // not a clue.
  useEffect(() => {
    if (won || done) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { setMood('waving'); replay(); }, IDLE_REPLAY_MS);
    };
    arm();
    window.addEventListener('pointerdown', arm);
    return () => { clearTimeout(timer); window.removeEventListener('pointerdown', arm); };
  }, [round, promptKey, won, done, replay]);

  const record = (skill: string | string[] | undefined, correct: boolean) => {
    const { recordSoundAttempt } = useGameStore.getState();
    asList(skill).forEach((id) => recordSoundAttempt(id, correct));
  };

  const win = useCallback(({ say, skill, at }: WinOptions = {}) => {
    if (lock.current) return;
    lock.current = true;
    cancel();
    const store = useGameStore.getState();
    record(skill, true);
    store.incrementStreak();
    streak.current += 1;
    playSoundEffect('correct');
    setWon(true);
    setWrongKey(null);
    setMood('celebrating');
    burstAt(at, themeFor(world.worldId || worldId).win, 26);

    const isLast = round >= total - 1;
    const voice = (async () => {
      await wait(230);
      await say?.();
      if (!alive.current || isLast) return;
      // Praise lands harder when it is not said every single time.
      if (streak.current % 3 === 0) await (streak.current === 3 ? speakClip('streak-3') : speakFeedback('correct'));
    })();

    void Promise.race([Promise.all([voice, wait(WIN_MIN_MS)]), wait(WIN_MAX_MS)]).then(() => {
      if (!alive.current) return;
      if (isLast) {
        if (!skipSave) {
          store.completeGame(worldId, gameId);
          store.addCoins(coins);
        }
        finishRef.current?.();
        setDone(true);
        return;
      }
      setRound((value) => value + 1);
      setWon(false);
      setMood('standing');
      lock.current = false;
    });
  }, [cancel, coins, gameId, round, skipSave, total, world.worldId, worldId]);

  /** A right step inside a round (one tile placed, one card sorted). */
  const step = useCallback(({ skill, at }: { skill?: string | string[]; at?: Element | null } = {}) => {
    record(skill, true);
    playSoundEffect('coin');
    setMood('excited');
    burstAt(at, 'stars', 9, 0.8);
    setTimeout(() => { if (alive.current && !lock.current) setMood('standing'); }, 900);
  }, []);

  const miss = useCallback(({ key, skill, say }: MissOptions) => {
    if (lock.current) return;
    cancel();
    record(skill, false);
    useGameStore.getState().resetStreak();
    streak.current = 0;
    playSoundEffect('wrong');
    setWrongKey(key);
    setMood('oops');
    setTimeout(() => {
      if (!alive.current) return;
      setWrongKey((current) => (current === key ? null : current));
      if (!lock.current) setMood('standing');
    }, WRONG_SHAKE_MS);
    void (async () => {
      await wait(420);
      if (alive.current && !lock.current) await say?.();
    })();
  }, [cancel]);

  return {
    round, won, done, mood, wrongKey, activeOption,
    isLast: round >= total - 1,
    replay, cancel, win, miss, step,
    /** Spread onto <GameShell>. */
    shell: { round: won ? round + 1 : round, totalRounds: total, complete: done, coins, onReplay: replay },
  };
}

export type GameFlow = ReturnType<typeof useGameFlow>;

/** Tile state from the flow: right, wrong, faded after the round, or plain. */
export function tileState(flow: GameFlow, key: string, isAnswer: boolean): 'right' | 'wrong' | 'quiet' | 'idle' {
  if (flow.won) return isAnswer ? 'right' : 'quiet';
  return flow.wrongKey === key ? 'wrong' : 'idle';
}
