'use client';

import { WORLD_BACKGROUNDS, WORLD_FOCUS } from '@/lib/worldBackgrounds';

/** Deterministic scatter: identical on server and client, no hydration noise. */
const MOTES = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 37 + 9) % 100,
  size: 8 + ((i * 13) % 9),
  duration: 11 + ((i * 7) % 9),
  delay: -((i * 5.3) % 19),
  tint: i % 4,
}));

const TINTS: Record<number, string[]> = {
  1: ['#F0387B', '#FFB703', '#22C1C3', '#8B5CF6'],
  2: ['#F9A8D4', '#F472B6', '#C4B5FD', '#FFFFFF'],
  3: ['#FFFFFF', '#CFF3FF', '#FFFFFF', '#E3FAFF'],
  4: ['#F6BD35', '#E2542B', '#A3C85A', '#F6BD35'],
  5: ['#FFD98A', '#FFBE3C', '#FFE9B8', '#FFD98A'],
  6: ['#FFF3B0', '#FFE066', '#D8FFF3', '#FFF3B0'],
};

/** Which way the scenery drifts: things fall, float up, or glow in place. */
const DRIFT: Record<number, string> = { 1: 'fall', 2: 'fall', 3: 'rise', 4: 'fall', 5: 'glow', 6: 'glow' };
const SHAPE: Record<number, string> = {
  1: '2px', 2: '80% 10% 80% 10%', 3: '50%', 4: '80% 10% 80% 10%', 5: '50%', 6: '50%',
};

/** Full-strength world art with a slow camera drift and light moving scenery. */
export default function WorldBackdrop({ worldId, dim = 0 }: { worldId: number; dim?: number }) {
  const image = WORLD_BACKGROUNDS[worldId];
  if (!image) return null;
  const drift = DRIFT[worldId];
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <img
        src={image}
        alt=""
        className="backdrop-drift absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: WORLD_FOCUS[worldId] }}
      />
      {dim > 0 && <div className="absolute inset-0" style={{ background: `rgba(20,12,40,${dim})` }} />}
      {MOTES.map((mote, i) => (
        <span
          key={i}
          className={`mote mote-${drift}`}
          style={{
            left: `${mote.left}%`,
            top: drift === 'glow' ? `${(i * 23 + 8) % 70}%` : undefined,
            width: mote.size,
            height: mote.size * (worldId === 1 ? 0.6 : 1),
            borderRadius: SHAPE[worldId],
            background: TINTS[worldId][mote.tint],
            boxShadow: drift === 'glow' ? `0 0 ${mote.size}px ${TINTS[worldId][mote.tint]}` : undefined,
            animationDuration: `${mote.duration}s`,
            animationDelay: `${mote.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
