'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { burst } from '@/components/fx/fx';
import { PlayIcon } from '@/components/ui/Icons';
import { createBlendVoice, preloadBlend } from '@/lib/blendVoice';

/** Lowercase print strokes in writing order, on a 100 x 120 grid. */
const STROKES: Record<string, string[]> = {
  a: ['M70 52 C62 36 32 38 32 65 C32 92 62 94 70 78', 'M70 40 V90'],
  b: ['M32 12 V90', 'M32 54 C40 36 70 38 70 65 C70 92 40 94 32 76'],
  c: ['M70 50 C60 36 30 38 30 65 C30 92 60 94 70 80'],
  d: ['M70 52 C62 36 32 38 32 65 C32 92 62 94 70 78', 'M70 12 V90'],
  e: ['M31 64 H70 C70 36 30 34 30 65 C30 92 58 95 70 82'],
  f: ['M66 20 C56 10 44 14 44 30 V90', 'M28 44 H62'],
  g: ['M70 52 C62 36 32 38 32 64 C32 90 62 92 70 76', 'M70 40 V98 C70 116 40 118 32 106'],
  h: ['M32 12 V90', 'M32 58 C40 36 68 36 68 60 V90'],
  i: ['M50 42 V90', 'M50 22 V23'],
  j: ['M56 42 V100 C56 116 38 118 32 108', 'M56 22 V23'],
  k: ['M34 12 V90', 'M66 42 L36 67 L68 90'],
  l: ['M50 12 V90'],
  m: ['M22 40 V90', 'M22 56 C28 36 50 36 50 56 V90', 'M50 56 C56 36 78 36 78 56 V90'],
  n: ['M32 40 V90', 'M32 58 C40 36 68 36 68 60 V90'],
  o: ['M50 40 C22 40 22 90 50 90 C78 90 78 40 50 40'],
  p: ['M32 40 V114', 'M32 54 C40 36 70 38 70 65 C70 92 40 94 32 76'],
  q: ['M70 52 C62 36 32 38 32 65 C32 92 62 94 70 78', 'M70 40 V114'],
  r: ['M36 40 V90', 'M36 58 C42 42 56 38 68 44'],
  s: ['M67 50 C58 36 34 38 34 52 C34 68 68 62 68 78 C68 94 40 94 32 80'],
  t: ['M48 18 V78 C48 90 58 92 66 86', 'M30 42 H66'],
  u: ['M32 40 V70 C32 94 62 94 68 72', 'M68 40 V90'],
  v: ['M30 40 L50 90 L70 40'],
  w: ['M20 40 L35 90 L50 48 L65 90 L80 40'],
  x: ['M32 40 L68 90', 'M68 40 L32 90'],
  y: ['M32 40 L51 84', 'M70 40 L42 114'],
  z: ['M32 42 H68 L32 90 H70'],
};

const REACH = 16;
const STEP = 3;

interface Props {
  letter: string;
  phonemeId: string;
  onDone: () => void;
}

/**
 * Trace the letter with a finger while it says its sound. Generous reach, and a
 * way onward if the fine motor work gets tiring: tracing must never be a wall.
 */
export default function LetterTracer({ letter, phonemeId, onDone }: Props) {
  const strokes = useMemo(() => STROKES[letter] ?? STROKES.l, [letter]);
  const svg = useRef<SVGSVGElement>(null);
  const paths = useRef<Array<SVGPathElement | null>>([]);
  const points = useRef<Array<Array<{ x: number; y: number }>>>([]);
  const [stroke, setStroke] = useState(0);
  const [at, setAt] = useState(0);
  const [ready, setReady] = useState(false);
  const [tired, setTired] = useState(false);
  const live = useRef({ stroke: 0, at: 0, down: false, done: false });
  const voice = useMemo(createBlendVoice, []);

  useLayoutEffect(() => {
    points.current = strokes.map((_, index) => {
      const path = paths.current[index];
      if (!path) return [];
      const length = path.getTotalLength();
      const count = Math.max(1, Math.round(length / STEP));
      return Array.from({ length: count + 1 }, (_, i) => path.getPointAtLength((length * i) / count));
    });
    setReady(true);
  }, [strokes]);

  useEffect(() => {
    preloadBlend([phonemeId]);
    const timer = setTimeout(() => setTired(true), 9000);
    return () => { clearTimeout(timer); voice.stop(); };
  }, [phonemeId, voice]);

  const follow = useCallback((clientX: number, clientY: number) => {
    const state = live.current;
    const box = svg.current?.getBoundingClientRect();
    const track = points.current[state.stroke];
    if (!box || !track || state.done) return;
    const x = ((clientX - box.left) / box.width) * 100;
    const y = ((clientY - box.top) / box.height) * 120;
    let next = state.at;
    // Allow small skips so quick fingers do not have to start again.
    for (let i = state.at; i < Math.min(track.length, state.at + 9); i += 1) {
      if (Math.hypot(track[i].x - x, track[i].y - y) <= REACH) next = i;
    }
    if (next === state.at && track.length > 2) return;
    state.at = next;
    setAt(next);
    if (next >= track.length - 2) {
      burst({ kind: 'petals', x: clientX, y: clientY, count: 10, power: 0.7 });
      state.stroke += 1;
      state.at = 0;
      state.down = false;
      voice.stop();
      setStroke(state.stroke);
      setAt(0);
      if (state.stroke >= strokes.length) {
        state.done = true;
        onDone();
      }
    }
  }, [onDone, strokes.length, voice]);

  const marker = ready ? points.current[stroke]?.[at] : undefined;

  return (
    <div className="relative mx-auto w-[min(72vw,19rem,38vh)]">
      <svg
        ref={svg}
        viewBox="0 0 100 120"
        role="img"
        aria-label={`Trace the letter ${letter}`}
        className="block w-full cursor-pointer touch-none select-none"
        onPointerDown={(event) => {
          if (live.current.done) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          live.current.down = true;
          voice.enter(phonemeId);
          follow(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => { if (live.current.down) follow(event.clientX, event.clientY); }}
        onPointerUp={() => { live.current.down = false; voice.stop(); }}
        onPointerCancel={() => { live.current.down = false; voice.stop(); }}
      >
        {strokes.map((d, index) => (
          <path key={d} ref={(node) => { paths.current[index] = node; }} d={d} fill="none" stroke="#E4DAF7" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {strokes.map((d, index) => {
          const total = Math.max(1, (points.current[index]?.length ?? 2) - 1);
          const progress = index < stroke ? 1 : index === stroke ? at / total : 0;
          return (
            <g key={`ink-${d}`}>
              <path d={d} fill="none" stroke="#fff" strokeWidth="2.2" strokeDasharray="0.5 6" strokeLinecap="round" />
              {progress > 0 && (
                <path d={d} pathLength={1} fill="none" stroke="var(--accent)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${progress} 2`} />
              )}
            </g>
          );
        })}
        {marker && stroke < strokes.length && (
          <g transform={`translate(${marker.x} ${marker.y})`} className="pointer-events-none">
            <circle r="9.5" fill="var(--glow)" opacity="0.45"><animate attributeName="r" values="8;13;8" dur="1.4s" repeatCount="indefinite" /></circle>
            <circle r="7" fill="#fff" stroke="var(--accent)" strokeWidth="3" />
          </g>
        )}
      </svg>
      {tired && stroke < strokes.length && (
        <button type="button" aria-label="Keep going" onClick={() => { if (!live.current.done) { live.current.done = true; voice.stop(); onDone(); } }} className="chunky chunky-plain absolute -bottom-2 -right-2 h-14 w-14 !rounded-full">
          <PlayIcon size={26} />
        </button>
      )}
    </div>
  );
}
