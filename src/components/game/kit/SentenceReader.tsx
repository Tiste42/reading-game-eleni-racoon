'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckIcon } from '@/components/ui/Icons';
import { getReadableUnits } from '@/content/connectedText';
import { speakPhoneme, speakWord, stopSpeaking } from '@/lib/speech';

interface Props {
  sentence: string;
  /** Her finger has been under every word. */
  onReadThrough?: () => void;
  size?: 'lg' | 'md';
  className?: string;
}

/**
 * A sentence she reads by moving a finger under it, the way she would in a book.
 * Sliding stays silent so the reading is hers. Tapping a word she is stuck on
 * gives its separate sounds (or says a heart word, which has no sounds to blend).
 */
export default function SentenceReader({ sentence, onReadThrough, size = 'lg', className = '' }: Props) {
  const words = sentence.split(' ');
  const [at, setAt] = useState(-1);
  const [seen, setSeen] = useState<number[]>([]);
  const gesture = useRef({ active: false, start: -1, moved: false });
  const helping = useRef(0);
  const reported = useRef(false);

  useEffect(() => {
    setSeen([]);
    setAt(-1);
    reported.current = false;
    const ticket = helping;
    return () => { ticket.current += 1; };
  }, [sentence]);

  const touch = useCallback((index: number) => {
    setAt(index);
    setSeen((current) => (current.includes(index) ? current : [...current, index]));
  }, []);

  useEffect(() => {
    if (seen.length < words.length || reported.current) return;
    reported.current = true;
    onReadThrough?.();
  }, [seen, words.length, onReadThrough]);

  const help = async (index: number) => {
    const ticket = ++helping.current;
    const word = words[index].toLowerCase().replace(/[^a-z]/g, '');
    const units = getReadableUnits(word);
    stopSpeaking();
    if (!units) { await speakWord(word); return; }
    for (const unit of units) {
      if (helping.current !== ticket) return;
      await speakPhoneme(unit);
    }
  };

  const wordAt = (x: number, y: number) => {
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-word]');
    return target ? Number(target.dataset.word) : -1;
  };

  return (
    <div
      className={`flex touch-none select-none flex-wrap items-end justify-center gap-x-1 gap-y-2 ${className}`}
      onPointerDown={(event) => {
        const index = wordAt(event.clientX, event.clientY);
        gesture.current = { active: true, start: index, moved: false };
        if (index >= 0) touch(index);
      }}
      onPointerMove={(event) => {
        if (!gesture.current.active) return;
        const index = wordAt(event.clientX, event.clientY);
        if (index < 0 || index === at) return;
        gesture.current.moved = true;
        touch(index);
      }}
      onPointerUp={() => {
        const { start, moved } = gesture.current;
        gesture.current.active = false;
        if (!moved && start >= 0) void help(start);
        setTimeout(() => setAt(-1), 260);
      }}
      onPointerCancel={() => { gesture.current.active = false; setAt(-1); }}
    >
      {words.map((word, index) => (
        <button
          key={`${word}-${index}`}
          type="button"
          data-word={index}
          onClick={(event) => { if (event.detail === 0) void help(index); }}
          className={`relative rounded-xl px-2 pb-2 pt-1 font-display font-semibold leading-none transition-colors duration-150 ${size === 'lg' ? 'text-[clamp(2.1rem,9.4vw,3.5rem)]' : 'text-[clamp(1.75rem,7.6vw,2.8rem)]'} ${at === index ? 'bg-[var(--glow)]/60 text-[var(--ink)]' : 'text-[var(--ink)]'}`}
        >
          {word}
          <span aria-hidden="true" className={`absolute inset-x-2 bottom-0 h-1.5 origin-left rounded-full bg-[var(--accent)] transition-transform duration-200 ${seen.includes(index) ? 'scale-x-100' : 'scale-x-0'}`} />
        </button>
      ))}
    </div>
  );
}

/** Opens the question once she says that she has finished reading. */
export function ReadItButton({ ready, onClick }: { ready: boolean; onClick: () => void }): ReactNode {
  return (
    <div className="flex justify-center">
      <button type="button" onClick={onClick} className={`chunky chunky-accent h-[4.8rem] w-full max-w-xs gap-3 px-6 font-display text-2xl font-bold ${ready ? 'chunky-invite' : ''}`}>
        <CheckIcon size={34} />
        I read it!
      </button>
    </div>
  );
}
