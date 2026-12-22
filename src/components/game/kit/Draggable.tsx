'use client';

import { motion, useMotionValue, animate } from 'framer-motion';
import { useRef, type ReactNode } from 'react';

interface Props {
  /** Called with the `data-drop` id under the finger, or null when missed. */
  onDrop: (zone: string | null, element: HTMLElement) => void;
  /** A plain tap also works, for small hands and keyboards. */
  onTap: (element: HTMLElement) => void;
  onHover?: (zone: string | null) => void;
  label: string;
  disabled?: boolean;
  state?: string;
  className?: string;
  children: ReactNode;
  'data-testid'?: string;
}

function zoneAt(x: number, y: number): string | null {
  for (const element of document.elementsFromPoint(x, y)) {
    const zone = (element as HTMLElement).closest?.('[data-drop]');
    if (zone) return zone.getAttribute('data-drop');
  }
  return null;
}

/**
 * Drag with a finger, or just tap. The tile lifts, follows, and springs home
 * when it is not accepted.
 */
export default function Draggable({ onDrop, onTap, onHover, label, disabled, state = 'idle', className = '', children, ...rest }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const dragged = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const home = () => {
    animate(x, 0, { type: 'spring', stiffness: 420, damping: 26 });
    animate(y, 0, { type: 'spring', stiffness: 420, damping: 26 });
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      disabled={disabled}
      data-state={state}
      data-testid={rest['data-testid']}
      className={`tile touch-none ${className}`}
      style={{ x, y }}
      drag={!disabled}
      dragMomentum={false}
      dragElastic={1}
      whileDrag={{ scale: 1.12, rotate: -4, zIndex: 50 }}
      onDragStart={() => { dragged.current = true; }}
      onDrag={(event) => {
        const point = event as PointerEvent;
        onHover?.(zoneAt(point.clientX, point.clientY));
      }}
      onDragEnd={(event) => {
        const point = event as PointerEvent;
        onHover?.(null);
        if (ref.current) onDrop(zoneAt(point.clientX, point.clientY), ref.current);
        home();
        // The browser sends a click after a drag; swallow only that one.
        setTimeout(() => { dragged.current = false; }, 60);
      }}
      onClick={() => {
        if (!dragged.current && ref.current) onTap(ref.current);
      }}
    >
      {children}
    </motion.button>
  );
}
