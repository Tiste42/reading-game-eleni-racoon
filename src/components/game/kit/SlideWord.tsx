'use client';

import { motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HandIcon } from '@/components/ui/Icons';
import { createBlendVoice, preloadBlend } from '@/lib/blendVoice';
import type { GraphemeUnit } from '@/content/types';

interface Props {
  units: readonly GraphemeUnit[];
  /** She slid through every sound, left to right, without lifting. */
  onBlend?: () => void;
  /** Reports 0..1 while sliding so a scene can follow the finger. */
  onTravel?: (progress: number, active: boolean) => void;
  showHint?: boolean;
  disabled?: boolean;
  size?: 'lg' | 'md';
  className?: string;
}

/**
 * A printed word she can slide a finger across. Sounds run into each other with
 * no gaps and stop when she lifts, which is the blending skill itself. It never
 * says the finished word: putting the sounds together stays her job.
 */
export default function SlideWord({
  units, onBlend, onTravel, showHint = false, disabled = false, size = 'lg', className = '',
}: Props) {
  const voice = useMemo(createBlendVoice, []);
  const strip = useRef<HTMLDivElement>(null);
  const gesture = useRef({ active: false, at: -1, next: 0, moved: false });
  const [at, setAt] = useState(-1);
  const [travel, setTravel] = useState(0);
  const [touched, setTouched] = useState(false);
  const wordKey = units.map((unit) => unit.phonemeId).join('-');

  useEffect(() => {
    preloadBlend(wordKey.split('-').length === units.length ? units.map((unit) => unit.phonemeId) : []);
    setTravel(0);
    setAt(-1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordKey]);
  useEffect(() => () => voice.stop(), [voice]);

  const move = useCallback((clientX: number) => {
    const box = strip.current?.getBoundingClientRect();
    if (!box) return;
    const progress = Math.max(0, Math.min(0.999, (clientX - box.left) / box.width));
    const index = Math.floor(progress * units.length);
    setTravel(progress);
    onTravel?.(progress, true);
    const state = gesture.current;
    if (index === state.at) return;
    if (state.at !== -1) state.moved = true;
    state.at = index;
    if (index === state.next) state.next += 1;
    setAt(index);
    voice.enter(units[index].phonemeId);
  }, [onTravel, units, voice]);

  const end = useCallback(() => {
    const state = gesture.current;
    if (!state.active) return;
    state.active = false;
    const finished = state.moved && state.next >= units.length;
    // A quick tap still deserves to be heard; a slide stops with the finger.
    setTimeout(() => { if (!gesture.current.active) { voice.stop(); setAt(-1); } }, state.moved ? 140 : 520);
    onTravel?.(finished ? 1 : 0, false);
    if (!finished) setTravel(0); else setTravel(1);
    if (finished) onBlend?.();
  }, [onBlend, onTravel, units.length, voice]);

  const letter = size === 'lg' ? 'text-[clamp(3.6rem,17vw,6.2rem)]' : 'text-[clamp(2.8rem,12vw,4.4rem)]';

  return (
    <div className={`w-full select-none ${className}`}>
      <div
        ref={strip}
        className={`relative flex w-full touch-none ${disabled ? '' : 'cursor-grab active:cursor-grabbing'}`}
        onPointerDown={(event) => {
          if (disabled) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          gesture.current = { active: true, at: -1, next: 0, moved: false };
          setTouched(true);
          move(event.clientX);
        }}
        onPointerMove={(event) => { if (gesture.current.active) move(event.clientX); }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {units.map((unit, index) => (
          <button
            key={`${unit.text}-${index}`}
            type="button"
            disabled={disabled}
            aria-label={`Sound ${unit.text}`}
            // Pointer sounds come from the strip; this serves keyboards only.
            onClick={(event) => {
              if (event.detail !== 0) return;
              voice.enter(unit.phonemeId);
              setAt(index);
              setTimeout(() => { voice.stop(); setAt(-1); }, 650);
            }}
            className="relative flex flex-1 flex-col items-center"
          >
            <motion.span
              animate={{ y: at === index ? -10 : 0, scale: at === index ? 1.16 : 1, color: at === index ? 'var(--accent)' : 'var(--ink)' }}
              transition={{ type: 'spring', stiffness: 520, damping: 22 }}
              className={`pointer-events-none font-display font-bold lowercase leading-[1.05] ${letter}`}
            >
              {unit.text}
            </motion.span>
          </button>
        ))}
      </div>

      {/* The path under the word: one dot per sound, one arrow to follow. */}
      <div aria-hidden="true" className="pointer-events-none relative mx-[6%] mt-1 h-7">
        <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-[var(--ink)]/15" />
        <div className="absolute left-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-[var(--accent)]" style={{ width: `${travel * 100}%` }} />
        {units.map((unit, index) => (
          <span
            key={index}
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white"
            style={{ left: `${((index + 0.5) / units.length) * 100}%`, background: travel * units.length >= index + 0.3 ? 'var(--accent)' : 'var(--tile-edge)' }}
          />
        ))}
        <svg className="absolute -right-3 top-1/2 -translate-y-1/2 text-[var(--ink)]/35" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3.5v17l14-8.5Z" /></svg>
        {showHint && !touched && (
          <span className="slide-hint absolute -top-1 -translate-x-1/2 text-[var(--ink)]"><HandIcon size={46} /></span>
        )}
      </div>
    </div>
  );
}
