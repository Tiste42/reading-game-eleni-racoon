'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import CoinCounter from '@/components/ui/CoinCounter';
import MusicToggle from '@/components/ui/MusicToggle';
import { GearIcon, HomeIcon, LockIcon, PlayIcon, StarIcon } from '@/components/ui/Icons';
import { WORLDS } from '@/lib/constants';
import { GAME_ART, worldArt } from '@/lib/gameArt';
import { findNextStop } from '@/lib/nextStop';
import { useGameStore } from '@/lib/store';
import { WORLD_BACKGROUNDS, WORLD_FOCUS } from '@/lib/worldBackgrounds';
import { themeFor, themeVars } from '@/lib/worldTheme';

/** Where each island sits: percent across, on an alternating course. */
const X = [31, 68, 32, 69, 31, 66];
const ROW = 100;

/** One smooth sea route through every island. */
const route = X.slice(1).reduce((path, x, i) => {
  const y = i * ROW + 50;
  return `${path} C ${X[i]} ${y + 62}, ${x} ${y + 38}, ${x} ${y + ROW}`;
}, `M ${X[0]} 50`);

function Island({ tint }: { tint: number }) {
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true" className="absolute left-1/2 top-1/2 w-[168%] max-w-none -translate-x-1/2 -translate-y-[46%]">
      <path d="M24 112 C14 58 70 22 122 26 C182 18 232 60 222 112 C222 164 170 184 118 180 C66 186 28 160 24 112Z" fill="#fff" opacity="0.35" />
      <path d="M36 110 C28 64 78 36 122 38 C176 32 214 68 208 112 C206 154 164 170 118 168 C72 172 38 150 36 110Z" fill="#F7DFA0" />
      <path d="M50 104 C46 68 86 48 122 50 C166 46 196 74 192 106 C188 138 158 150 118 150 C78 152 52 134 50 104Z" fill={tint % 2 ? '#8FCB5C' : '#7CC47A'} />
      <g fill="#4E9E4B">
        <circle cx="44" cy="92" r="13" /><circle cx="34" cy="104" r="10" /><circle cx="200" cy="124" r="13" /><circle cx="190" cy="136" r="10" />
      </g>
    </svg>
  );
}

export default function WorldMap({ onTitle }: { onTitle: () => void }) {
  const router = useRouter();
  const passportStamps = useGameStore((state) => state.passportStamps);
  const progress = useGameStore((state) => state.worldProgress);
  const isWorldUnlocked = useGameStore((state) => state.isWorldUnlocked);
  const next = findNextStop(progress);
  const here = useRef<HTMLDivElement>(null);

  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }); }, []);

  return (
    <div className="map-sea relative min-h-[100dvh]" style={themeVars(3)}>
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <button type="button" onClick={onTitle} className="hud-button h-12 w-12" aria-label="Home"><HomeIcon size={26} /></button>
        <div className="flex items-center gap-2">
          <CoinCounter />
          <MusicToggle className="h-11 w-11" />
          <button type="button" onClick={() => router.push('/parent')} className="hud-button h-11 w-11" aria-label="Settings"><GearIcon size={24} /></button>
        </div>
      </header>

      <main className="relative mx-auto max-w-2xl pb-40 pt-20">
        <svg aria-hidden="true" viewBox={`0 0 100 ${WORLDS.length * ROW}`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-40 top-20 h-[calc(100%-15rem)] w-full">
          <path d={route} fill="none" stroke="#0B6C97" strokeOpacity="0.28" strokeWidth="13" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={route} fill="none" stroke="#FFF7DC" strokeWidth="8" strokeLinecap="round" strokeDasharray="1 19" vectorEffect="non-scaling-stroke" />
        </svg>

        {WORLDS.map((world, index) => {
          const unlocked = isWorldUnlocked(world.id);
          const stamped = passportStamps.includes(world.id);
          const done = progress[world.id]?.gamesCompleted.length ?? 0;
          const current = world.id === next.worldId;
          const theme = themeFor(world.id);
          const left = X[index] < 50;
          return (
            <div key={world.id} ref={current ? here : undefined} className="relative h-[clamp(13rem,56vw,17.5rem)]">
              <motion.div
                className="absolute top-1/2 w-[clamp(8.4rem,37vw,12rem)]"
                style={{ left: `${X[index]}%`, x: '-50%', y: '-56%' }}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: Math.min(index, 4) * 0.07, type: 'spring', stiffness: 260, damping: 18 }}
              >
                <Island tint={index} />
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-label={world.name}
                  onClick={() => router.push(`/world/${world.id}`)}
                  className="relative block aspect-square w-full rounded-full transition-transform active:translate-y-1.5"
                  style={{ boxShadow: `0 0 0 7px #fff, 0 9px 0 7px ${unlocked ? theme.accentEdge : '#7F8FA3'}, 0 20px 24px 4px rgba(0,50,80,0.35)` }}
                >
                  {current && <span aria-hidden="true" className="ring-out" style={{ borderColor: '#FFD23F' }} />}
                  <img src={WORLD_BACKGROUNDS[world.id]} alt="" className={`h-full w-full rounded-full object-cover ${unlocked ? '' : 'brightness-75 grayscale'}`} style={{ objectPosition: WORLD_FOCUS[world.id] }} />
                  {!unlocked && <span className="absolute inset-0 grid place-items-center text-white drop-shadow-[0_3px_4px_rgba(0,0,0,0.5)]"><LockIcon size={58} /></span>}
                </button>
                <div className="relative z-10 -mt-5 flex flex-col items-center">
                  <span className="whitespace-nowrap rounded-full px-4 py-1.5 font-display text-[1.05rem] font-bold text-white shadow-[0_4px_0_rgba(0,0,0,0.22)]" style={{ background: unlocked ? theme.accent : '#7F8FA3' }}>{world.name}</span>
                  {unlocked && (
                    <span className="mt-1 flex rounded-full bg-[#0A4672]/80 px-2 py-1" role="img" aria-label={`${done} of ${world.games.length} games finished`}>
                      {world.games.map((game, i) => <StarIcon key={game.id} size={19} className={i < done ? 'text-[#FFD23F]' : 'text-white/25'} />)}
                    </span>
                  )}
                </div>
                {current && (
                  <img src={worldArt(world.id)} alt="" className={`bob absolute bottom-[14%] z-10 h-[82%] w-auto max-w-none drop-shadow-[0_8px_8px_rgba(0,40,60,0.4)] ${left ? 'left-[84%]' : 'right-[84%]'}`} />
                )}
                {stamped && !current && (
                  <span aria-hidden="true" className={`absolute top-[2%] z-10 grid h-[44%] w-[44%] place-items-center rounded-full bg-white p-1.5 shadow-[0_5px_0_#E0B34C] ${left ? 'left-[78%] rotate-6' : 'right-[78%] -rotate-6'}`}>
                    <img src={GAME_ART[`boss-${world.id}`]} alt="" className="h-full w-full object-contain" />
                  </span>
                )}
              </motion.div>
            </div>
          );
        })}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30">
        <div className="tray px-3 pb-[max(env(safe-area-inset-bottom),1.1rem)] pt-4">
        <div className="mx-auto flex max-w-xl items-stretch gap-3">
          <button type="button" onClick={() => router.push('/shop')} aria-label="Leni's Shop" className="chunky chunky-plain h-[4.8rem] w-16 shrink-0 sm:w-[4.8rem] p-2">
            <img src="/images/art/shop/lollipop.webp" alt="" className="h-full w-full object-contain" />
          </button>
          <button type="button" onClick={() => router.push(`/world/${next.worldId}/${next.gameId}`)} className="chunky chunky-accent chunky-invite h-[4.8rem] min-w-0 flex-1 gap-2 px-2.5 text-[1.05rem] sm:text-xl">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white p-1.5 sm:h-14 sm:w-14"><img src={GAME_ART[next.gameId]} alt="" className="h-full w-full object-contain" /></span>
            <span className="line-clamp-3 min-w-0 text-left leading-[1.05]">{next.name}</span>
            <PlayIcon size={22} className="shrink-0" />
          </button>
          <button type="button" onClick={() => router.push('/library')} aria-label="Leni's Library" className="chunky chunky-plain h-[4.8rem] w-16 shrink-0 sm:w-[4.8rem] p-1.5">
            <img src="/images/art/eleni/eleni-reading.webp" alt="" className="h-full w-full object-contain" />
          </button>
        </div>
        </div>
      </nav>
    </div>
  );
}
