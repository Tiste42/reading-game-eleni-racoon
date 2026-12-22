'use client';

import type { ReactNode } from 'react';

/** Two rolling wave bands. `level` is the height in px of the water. */
export function Sea({ level = 120, front = '#1B9ED0', back = '#54C6E8', className = '' }: {
  level?: number; front?: string; back?: string; className?: string;
}) {
  const wave = 'M0 18 C 30 2, 60 2, 90 18 S 150 34, 180 18 S 240 2, 270 18 S 330 34, 360 18 V 400 H 0 Z';
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${className}`} style={{ height: level }}>
      <svg className="sea sea-back" viewBox="0 0 360 400" preserveAspectRatio="none"><path d={wave} fill={back} /></svg>
      <svg className="sea sea-front" viewBox="0 0 360 400" preserveAspectRatio="none"><path d={wave} fill={front} /></svg>
    </div>
  );
}

/** A little sailboat whose sail is a page: the word goes on it. */
export function Boat({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative z-10 mx-auto w-full rounded-[1.6rem_1.6rem_1.2rem_1.2rem] bg-[var(--tile)] px-4 pb-3 pt-3 shadow-[0_8px_0_var(--tile-edge),0_16px_24px_rgba(0,0,0,0.25)]">
        {children}
      </div>
      <svg aria-hidden="true" viewBox="0 0 320 92" className="mx-auto -mt-1 block w-[92%]">
        <rect x="154" y="0" width="12" height="30" rx="3" fill="#7A4A21" />
        <path d="M8 26 H312 L276 84 Q272 90 262 90 H58 Q48 90 44 84 Z" fill="#D9452F" />
        <path d="M8 26 H312 L305 38 H15 Z" fill="#FFF3DC" />
        <path d="M24 52 H296 L290 62 H30 Z" fill="#B53320" />
        <circle cx="100" cy="72" r="6" fill="#FFF3DC" /><circle cx="160" cy="72" r="6" fill="#FFF3DC" /><circle cx="220" cy="72" r="6" fill="#FFF3DC" />
      </svg>
    </div>
  );
}
