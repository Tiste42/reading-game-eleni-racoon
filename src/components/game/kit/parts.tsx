'use client';

import { motion } from 'framer-motion';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import EleniCharacter, { type EleniPose } from '@/components/eleni/EleniCharacter';
import { SpeakerIcon } from '@/components/ui/Icons';
import WordCard from '@/components/ui/WordCard';

export type TileState = 'idle' | 'right' | 'wrong' | 'quiet' | 'held' | 'spoken';

/** The world above the shelf. Things in it stand on the shelf's edge. */
export function Scene({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`relative mx-auto flex min-h-[250px] w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 ${className}`}>
      {children}
    </section>
  );
}

/** The shelf that holds the answers, within thumb reach. */
export function Tray({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`tray relative w-full px-4 pb-[max(env(safe-area-inset-bottom),1.6rem)] pt-6 ${className}`}>
      <div className="mx-auto w-full max-w-2xl">{children}</div>
    </section>
  );
}

/** Eleni standing on the shelf beside whatever she is showing. */
export function ElenisTurn({ mood, children, bubble = true, size = 'clamp(118px, 34vw, 230px)', className = '' }: {
  mood: EleniPose;
  children?: ReactNode;
  bubble?: boolean;
  size?: string;
  className?: string;
}) {
  return (
    <div className={`mt-auto flex w-full items-end justify-center gap-3 ${className}`}>
      <EleniCharacter pose={mood} size={size} className="-mb-2" />
      {children && (
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
          style={{ transformOrigin: '0% 90%' }}
          className={`mb-8 min-w-0 ${bubble ? 'bubble bubble-left px-5 py-4' : ''}`}
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

type TileProps = ButtonHTMLAttributes<HTMLButtonElement> & { state?: TileState; 'data-testid'?: string };

export const Tile = forwardRef<HTMLButtonElement, TileProps>(function Tile(
  { state = 'idle', className = '', children, ...rest }, ref,
) {
  return (
    <button ref={ref} type="button" data-state={state} className={`tile ${className}`} {...rest}>
      {children}
    </button>
  );
});

/** A picture answer. The word is its accessible name but is never printed. */
export const PictureTile = forwardRef<HTMLButtonElement, TileProps & { word: string }>(function PictureTile(
  { word, className = '', ...rest }, ref,
) {
  return (
    <Tile ref={ref} className={`aspect-square w-full p-[9%] ${className}`} {...rest}>
      <WordCard word={word} size="fill" />
    </Tile>
  );
});

/** A word answer she has to read. */
export const WordTile = forwardRef<HTMLButtonElement, TileProps & { word: string }>(function WordTile(
  { word, className = '', ...rest }, ref,
) {
  return (
    <Tile ref={ref} className={`min-h-[5.2rem] w-full px-3 ${className}`} {...rest}>
      <span className="font-display text-[clamp(2.3rem,10vw,3.4rem)] font-bold lowercase leading-none tracking-wide">{word}</span>
    </Tile>
  );
});

export const LetterTile = forwardRef<HTMLButtonElement, TileProps & { letter: string }>(function LetterTile(
  { letter, className = '', ...rest }, ref,
) {
  return (
    <Tile ref={ref} aria-label={letter} className={`aspect-square ${className}`} {...rest}>
      <span className="font-display text-[clamp(2.5rem,11vw,3.9rem)] font-bold lowercase leading-none">{letter}</span>
    </Tile>
  );
});

/** Even three-across grid that also works for two or four answers. */
export function Choices({ count, children }: { count: number; children: ReactNode }) {
  const columns = count === 4 ? 'grid-cols-4 max-sm:grid-cols-2 max-sm:max-w-[19rem]' : count === 2 ? 'grid-cols-2 max-w-md' : 'grid-cols-3';
  return <div className={`mx-auto grid w-full gap-4 ${columns}`}>{children}</div>;
}

/** The big "listen" button. Rings show that it is something to hear. */
export function SoundButton({ label, onClick, className = '', invite = true }: {
  label: string; onClick: () => void; className?: string; invite?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`chunky chunky-accent relative !rounded-full ${className || 'h-28 w-28'}`}
    >
      {invite && <span className="ring-out" aria-hidden="true" />}
      <SpeakerIcon size={58} />
    </button>
  );
}

/** Wraps round content so each new question arrives instead of blinking in. */
export function RoundEntrance({ id, children, className = '' }: { id: string | number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      key={id}
      initial={{ y: 26, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
