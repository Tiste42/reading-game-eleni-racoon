'use client';

import { createContext, useContext, useMemo } from 'react';
import type { EleniCostume } from '@/components/eleni/EleniCharacter';

const WORLD_COSTUMES: Record<number, EleniCostume> = {
  1: 'sombrero',
  2: 'beret',
  3: 'sailor',
  4: 'knight',
  5: 'explorer',
  6: 'surfer',
};

export interface NextStop {
  /** What the big button leads to, e.g. the next game's picture. */
  picture: string;
  label: string;
  go: () => void;
}

interface WorldContextValue {
  worldId: number;
  costume?: EleniCostume;
  gameId?: string;
  /** Where play continues after this game, when there is somewhere to go. */
  next?: NextStop;
}

const WorldContext = createContext<WorldContextValue>({ worldId: 0 });

export function WorldProvider({ worldId, gameId, next, children }: {
  worldId: number;
  gameId?: string;
  next?: NextStop;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({ worldId, costume: WORLD_COSTUMES[worldId], gameId, next }),
    [worldId, gameId, next],
  );
  return <WorldContext.Provider value={value}>{children}</WorldContext.Provider>;
}

export function useWorldContext() {
  return useContext(WorldContext);
}
