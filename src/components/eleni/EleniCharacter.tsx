'use client';

import { motion, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import { useState } from 'react';
import { useWorldContext } from '@/lib/WorldContext';

export type EleniPose = 'standing' | 'excited' | 'celebrating' | 'waving' | 'oops';
export type EleniCostume = 'sombrero' | 'beret' | 'sailor' | 'knight' | 'explorer' | 'surfer' | 'reading' | 'thinking';

const art = (name: string) => `/images/art/eleni/eleni-${name}.webp`;
const FALLBACK = '/images/eleni/eleni-base.png';

interface EleniCharacterProps {
  pose?: EleniPose;
  /** Pass null to show the plain pose even inside a world. */
  costume?: EleniCostume | null;
  size?: number | string;
  className?: string;
  onClick?: () => void;
  animate?: boolean;
  shadow?: boolean;
}

/** Feet stay planted: every move squashes and stretches from the ground up. */
const MOVES: Record<EleniPose, TargetAndTransition> = {
  standing: { scaleY: [1, 1.018, 1], scaleX: [1, 0.992, 1], y: 0, rotate: 0, transition: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } },
  waving: { rotate: [0, -2.5, 2, 0], y: 0, transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } },
  excited: {
    y: ['0%', '0%', '-9%', '0%', '0%'],
    scaleY: [1, 0.93, 1.05, 0.95, 1],
    scaleX: [1, 1.05, 0.97, 1.04, 1],
    transition: { duration: 0.85, repeat: Infinity, repeatDelay: 0.5, times: [0, 0.2, 0.52, 0.84, 1], ease: 'easeInOut' },
  },
  celebrating: {
    y: ['0%', '0%', '-24%', '0%', '0%'],
    scaleY: [1, 0.84, 1.1, 0.88, 1],
    scaleX: [1, 1.12, 0.93, 1.09, 1],
    rotate: [0, 0, 7, 0, 0],
    transition: { duration: 0.72, repeat: 1, times: [0, 0.18, 0.5, 0.82, 1], ease: 'easeInOut' },
  },
  oops: { rotate: [0, -7, 6, -4, 0], scaleY: [1, 0.95, 0.97, 0.98, 1], y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const POSE_ART: Record<EleniPose, string> = {
  standing: 'standing', excited: 'excited', celebrating: 'celebrating', waving: 'waving', oops: 'thinking',
};

export default function EleniCharacter({
  pose = 'standing',
  costume,
  size = 200,
  className = '',
  onClick,
  animate = true,
  shadow = true,
}: EleniCharacterProps) {
  const [useFallback, setUseFallback] = useState(false);
  const world = useWorldContext();
  const calm = useReducedMotion();
  const outfit = costume === null ? undefined : costume ?? world.costume;
  const src = useFallback ? FALLBACK : art(outfit ?? POSE_ART[pose]);

  return (
    <div
      className={`relative inline-block shrink-0 ${className}`}
      style={{ width: size, aspectRatio: '1 / 1' }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      aria-label={onClick ? 'Eleni the Raccoon' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {shadow && (
        <span aria-hidden="true" className="absolute bottom-[-2%] left-[18%] h-[9%] w-[64%] rounded-[50%] bg-black/25 blur-[3px]" />
      )}
      <motion.img
        src={src}
        alt="Eleni the Raccoon"
        draggable={false}
        className="relative h-full w-full select-none object-contain"
        style={{ transformOrigin: '50% 100%' }}
        animate={animate && !calm ? MOVES[pose] : undefined}
        onError={() => setUseFallback(true)}
      />
    </div>
  );
}
