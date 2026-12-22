'use client';

import { motion } from 'framer-motion';
import { useRef, useState, type ReactNode } from 'react';
import Draggable from '@/components/game/kit/Draggable';
import type { LetterBankTile } from '@/components/game/kit/useWordRounds';
import type { GraphemeUnit } from '@/content/types';
import { speakPhoneme } from '@/lib/speech';

interface Props {
  units: readonly GraphemeUnit[];
  tiles: readonly LetterBankTile[];
  /** Slots already filled when the step opens (letter-swap games). */
  prefilled?: readonly number[];
  disabled?: boolean;
  onPlace: (unit: GraphemeUnit, slot: Element | null, finished: boolean) => void;
  onWrong: (needed: GraphemeUnit, tile: GraphemeUnit) => void;
  /** Lays out the two halves: the boxes and the loose letters. */
  children: (slots: ReactNode, bank: ReactNode) => ReactNode;
}

/**
 * Build a word from loose letters. Extra letters are mixed in, every tile says
 * its own sound, and tiles can be dragged to any box or tapped in order.
 */
export default function WordBuilder({ units, tiles, prefilled = [], disabled = false, onPlace, onWrong, children }: Props) {
  const [filled, setFilled] = useState<Record<number, string>>(
    () => Object.fromEntries(prefilled.map((slot) => [slot, 'given'])),
  );
  const [wrong, setWrong] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const used = new Set(Object.values(filled));
  const nextSlot = units.findIndex((_, index) => !(index in filled));
  const complete = nextSlot === -1;

  const place = (tile: LetterBankTile, slot: number) => {
    if (disabled || complete || slot in filled) return;
    if (tile.unit.text === units[slot].text) {
      const next = { ...filled, [slot]: tile.id };
      setFilled(next);
      onPlace(units[slot], root.current?.querySelector(`[data-drop="slot-${slot}"]`) ?? null, Object.keys(next).length === units.length);
    } else {
      setWrong(tile.id);
      setTimeout(() => setWrong(null), 480);
      onWrong(units[slot], tile.unit);
    }
    // Her own letter, right or wrong, always says its sound.
    void speakPhoneme(tile.unit.phonemeId);
  };

  const slots = (
    <div className="flex justify-center gap-3">
      {units.map((unit, index) => {
        const full = index in filled;
        const look = full
          ? 'border-transparent bg-[var(--tile)] shadow-[0_7px_0_var(--tile-edge)]'
          : hover === `slot-${index}` ? 'border-dashed scale-110 border-[var(--glow)] bg-white/80'
            : index === nextSlot ? 'border-dashed border-white bg-white/45' : 'border-dashed border-white/70 bg-white/25';
        return (
          <div
            key={index}
            data-drop={full ? undefined : `slot-${index}`}
            className={`grid aspect-square w-[clamp(72px,22vw,108px)] place-items-center rounded-[1.4rem] border-4 transition-all duration-150 ${look}`}
          >
            {full && (
              <motion.span
                initial={{ scale: 0.4, y: -18 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 480, damping: 16 }}
                className="font-display text-[clamp(2.8rem,13vw,4.4rem)] font-bold lowercase leading-none text-[var(--ink)]"
              >
                {unit.text}
              </motion.span>
            )}
          </div>
        );
      })}
    </div>
  );

  const bank = (
    <div className="mx-auto grid max-w-lg gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(tiles.length, 5)}, minmax(0, 1fr))` }}>
      {tiles.map((tile) => {
        const gone = used.has(tile.id);
        return (
          <Draggable
            key={tile.id}
            label={tile.unit.text}
            disabled={disabled || gone || complete}
            state={wrong === tile.id ? 'wrong' : 'idle'}
            className={`aspect-[5/6] w-full ${gone ? 'invisible' : ''}`}
            onHover={setHover}
            onTap={() => place(tile, nextSlot)}
            onDrop={(zone) => {
              if (zone?.startsWith('slot-')) place(tile, Number(zone.slice(5)));
            }}
          >
            <span className="font-display text-[clamp(2.3rem,11vw,3.9rem)] font-bold lowercase leading-none">{tile.unit.text}</span>
          </Draggable>
        );
      })}
    </div>
  );

  return <div ref={root} className="game-split flex flex-1 flex-col">{children(slots, bank)}</div>;
}
