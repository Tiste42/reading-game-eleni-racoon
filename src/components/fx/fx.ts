/** Tiny event bus so any game can trigger particles without prop drilling. */
export type FxKind =
  | 'confetti' | 'stars' | 'petals' | 'splash' | 'bubbles' | 'dust'
  | 'hearts' | 'leaves' | 'smoke' | 'sparks';

export interface FxBurst {
  kind: FxKind;
  x: number;
  y: number;
  count?: number;
  power?: number;
}

type Listener = (burst: FxBurst) => void;
const listeners = new Set<Listener>();

export function onFx(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function burst(options: FxBurst): void {
  listeners.forEach((listener) => listener(options));
}

/** Burst from the middle of an element (falls back to the screen centre). */
export function burstAt(element: Element | null | undefined, kind: FxKind, count?: number, power?: number): void {
  if (typeof window === 'undefined') return;
  const rect = element?.getBoundingClientRect();
  burst({
    kind,
    count,
    power,
    x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
    y: rect ? rect.top + rect.height / 2 : window.innerHeight / 2,
  });
}

/** Two confetti cannons from the lower corners, for the end of a game. */
export function celebrateFx(): void {
  if (typeof window === 'undefined') return;
  const { innerWidth: w, innerHeight: h } = window;
  burst({ kind: 'confetti', x: w * 0.08, y: h * 0.72, count: 60, power: 1.5 });
  burst({ kind: 'confetti', x: w * 0.92, y: h * 0.72, count: 60, power: 1.5 });
  burst({ kind: 'stars', x: w * 0.5, y: h * 0.36, count: 22, power: 1.1 });
}
