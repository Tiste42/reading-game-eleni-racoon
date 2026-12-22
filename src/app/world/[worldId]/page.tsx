'use client';

import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import WorldBackdrop from '@/components/fx/WorldBackdrop';
import CoinCounter from '@/components/ui/CoinCounter';
import MusicToggle from '@/components/ui/MusicToggle';
import { BackIcon, CheckIcon, GearIcon, LockIcon } from '@/components/ui/Icons';
import { WORLDS } from '@/lib/constants';
import { GAME_ART, worldArt } from '@/lib/gameArt';
import { speakClip, stopSpeaking } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { themeVars } from '@/lib/worldTheme';

/** Stops along the trail, in percent of the trail box: five games, then the friend. */
const STOPS = [[27, 10], [70, 24], [29, 40], [71, 55], [28, 70], [66, 87]] as const;
const trail = STOPS.slice(1).reduce((path, [x, y], i) => {
  const [fromX, fromY] = STOPS[i];
  const bend = (y - fromY) * 0.62;
  return `${path} C ${fromX} ${fromY + bend}, ${x} ${y - bend}, ${x} ${y}`;
}, `M ${STOPS[0][0]} ${STOPS[0][1]}`);

export default function WorldHubPage() {
  const params = useParams();
  const router = useRouter();
  const hydrated = useHydrated();
  const worldId = Number(params.worldId);
  const world = WORLDS.find((entry) => entry.id === worldId);
  const progress = useGameStore((state) => state.worldProgress[worldId]);
  const freePlay = useGameStore((state) => state.freePlay);
  const isGameUnlocked = useGameStore((state) => state.isGameUnlocked);
  const isWorldUnlocked = useGameStore((state) => state.isWorldUnlocked);
  const setCurrentWorld = useGameStore((state) => state.setCurrentWorld);
  const open = hydrated && Boolean(world) && isWorldUnlocked(worldId);

  useEffect(() => { setCurrentWorld(worldId); }, [worldId, setCurrentWorld]);
  useEffect(() => {
    if (hydrated && !open) router.replace('/');
  }, [hydrated, open, router]);

  // The first visit gets a proper welcome from Leni.
  useEffect(() => {
    if (!open || useGameStore.getState().worldProgress[worldId]?.gamesCompleted.length) return;
    const hello = setTimeout(() => { void speakClip(`world-${worldId}-intro`); }, 500);
    return () => { clearTimeout(hello); stopSpeaking(); };
  }, [open, worldId]);

  if (!world || !open) return <div className="min-h-[100dvh] bg-[#BFE3EE]" />;

  const finished = progress?.gamesCompleted ?? [];
  const bossOpen = freePlay || finished.length >= world.games.length;
  const nextIndex = world.games.findIndex((game) => !finished.includes(game.id));
  const here = nextIndex === -1 ? STOPS.length - 1 : nextIndex;
  const stops = [
    ...world.games.map((game, index) => ({ game, unlocked: isGameUnlocked(worldId, index), done: finished.includes(game.id), boss: false })),
    { game: world.bossGame, unlocked: bossOpen, done: Boolean(progress?.bossCompleted), boss: true },
  ];

  return (
    <div className="relative min-h-[100dvh] overflow-hidden" style={themeVars(worldId)}>
      <WorldBackdrop worldId={worldId} dim={0.12} />
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col px-3 pb-[max(env(safe-area-inset-bottom),1rem)] pt-[max(env(safe-area-inset-top),0.75rem)]">
        <header className="flex items-center justify-between">
          <button type="button" onClick={() => router.push('/')} className="hud-button h-12 w-12" aria-label="Back to map"><BackIcon size={28} /></button>
          <div className="flex items-center gap-2">
            <CoinCounter />
            <MusicToggle className="h-11 w-11" />
            <button type="button" onClick={() => router.push('/parent')} className="hud-button h-11 w-11" aria-label="Settings"><GearIcon size={24} /></button>
          </div>
        </header>

        <motion.h1
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 17 }}
          className="mx-auto mt-3 -rotate-1 rounded-[1.4rem] bg-[var(--accent)] px-7 py-2.5 text-center font-display text-[clamp(1.6rem,7vw,2.5rem)] font-bold leading-tight text-white shadow-[0_7px_0_var(--accent-edge),0_16px_22px_rgba(0,0,0,0.28)]"
        >
          {world.name}
        </motion.h1>

        <div className="relative mt-5 min-h-[37rem] flex-1">
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <path d={trail} fill="none" stroke="rgba(30,12,40,0.3)" strokeWidth="26" strokeLinecap="round" vectorEffect="non-scaling-stroke" transform="translate(0 0.7)" />
            <path d={trail} fill="none" stroke="var(--tile)" strokeWidth="22" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d={trail} fill="none" stroke="var(--tile-edge)" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 15" vectorEffect="non-scaling-stroke" />
          </svg>

          {stops.map(({ game, unlocked, done, boss }, index) => {
            const [x, y] = STOPS[index];
            const current = index === here && unlocked;
            const left = x < 50;
            return (
              <motion.div
                key={game.id}
                className={`absolute ${boss ? 'w-[clamp(7.2rem,min(34vw,20vh),11rem)]' : 'w-[clamp(5.4rem,min(25vw,13vh),8rem)]'}`}
                style={{ left: `${x}%`, top: `${y}%`, x: '-50%', y: '-50%' }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.08 + index * 0.07, type: 'spring', stiffness: 300, damping: 16 }}
              >
                <button
                  type="button"
                  aria-label={game.name}
                  disabled={!unlocked}
                  onClick={() => router.push(`/world/${worldId}/${game.id}`)}
                  className={`tile aspect-square w-full p-[13%] ${boss ? '!rounded-full' : '!rounded-[2rem]'}`}
                  style={boss && unlocked ? { background: 'var(--glow)' } : undefined}
                >
                  {current && <span aria-hidden="true" className="ring-out" />}
                  <img
                    src={GAME_ART[game.id]}
                    alt=""
                    className={`h-full w-full object-contain ${unlocked && (!boss || done) ? '' : 'opacity-45 brightness-0'}`}
                  />
                  {!unlocked && <span className="absolute -bottom-2 -right-2 grid h-10 w-10 place-items-center rounded-full bg-[var(--tray)] text-white"><LockIcon size={24} /></span>}
                  {done && <span className="absolute -right-2 -top-2 grid h-10 w-10 place-items-center rounded-full bg-[#2BBD62] text-white shadow-[0_3px_0_#13813F]"><CheckIcon size={26} /></span>}
                </button>
                <span className={`relative mx-auto mt-2.5 block w-max max-w-[9.5rem] rounded-full px-3 py-1 text-center font-display text-[0.95rem] font-semibold leading-tight ${unlocked ? 'bg-white text-[var(--ink)]' : 'bg-white/65 text-[var(--ink)]/70'}`} style={{ left: '50%', transform: 'translateX(-50%)', position: 'relative' }}>{game.name}</span>
                {current && (
                  <img src={worldArt(worldId)} alt="" className={`bob pointer-events-none absolute -bottom-[6%] h-[clamp(6.6rem,28vw,10rem)] w-auto max-w-none drop-shadow-[0_9px_8px_rgba(0,0,0,0.35)] ${left ? 'left-[96%]' : 'right-[96%]'}`} />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
