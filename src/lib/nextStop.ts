import { WORLDS } from '@/lib/constants';
import type { WorldProgress } from '@/lib/store';

export interface Stop {
  worldId: number;
  gameId: string;
  name: string;
}

/** The first thing she has not finished yet, for the one-tap "keep going" button. */
export function findNextStop(progress: Record<number, WorldProgress>): Stop {
  for (const world of WORLDS) {
    const done = progress[world.id];
    const game = world.games.find((entry) => !done?.gamesCompleted.includes(entry.id));
    if (game) return { worldId: world.id, gameId: game.id, name: game.name };
    if (!done?.bossCompleted) return { worldId: world.id, gameId: world.bossGame.id, name: world.bossGame.name };
  }
  // Everything is finished: blending is always worth another ride.
  const coast = WORLDS[2];
  return { worldId: coast.id, gameId: coast.games[0].id, name: coast.games[0].name };
}
