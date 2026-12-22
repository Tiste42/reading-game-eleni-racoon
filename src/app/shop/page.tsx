'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { burst, burstAt, celebrateFx, type FxKind } from '@/components/fx/fx';
import CoinCounter from '@/components/ui/CoinCounter';
import { BackIcon, CoinIcon, LockIcon } from '@/components/ui/Icons';
import { playSoundEffect } from '@/lib/audio';
import { SHOP_ITEMS, type ShopItem } from '@/lib/shopItems';
import { speakFeedback } from '@/lib/speech';
import { useGameStore } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { themeVars } from '@/lib/worldTheme';

const art = (id: string) => `/images/art/shop/${id}.webp`;

/** What each toy does when she plays with it in the toybox. */
const TRICKS: Partial<Record<string, FxKind>> = {
  'bubble-machine': 'bubbles', goldfish: 'splash', 'pirate-ship': 'splash', jetpack: 'smoke', 'race-car': 'smoke',
  'magic-wand': 'sparks', 'dragon-egg': 'sparks', teddy: 'hearts', 'balloon-unicorn': 'hearts', 'cotton-candy': 'petals',
  'fairy-wings': 'petals', 'disco-ball': 'confetti', 'bouncy-castle': 'confetti', cupcake: 'confetti',
};

export default function ShopPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const coins = useGameStore((state) => state.coins);
  const ownedItems = useGameStore((state) => state.ownedItems);
  const buyItem = useGameStore((state) => state.buyItem);
  const [bought, setBought] = useState<ShopItem | null>(null);
  const [short, setShort] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ id: string; turn: number }>({ id: '', turn: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!hydrated) return <div className="min-h-[100dvh] bg-[#FFD9EC]" />;

  const buy = (item: ShopItem, element: Element) => {
    clearTimeout(timer.current);
    if (!buyItem(item.id, item.price)) {
      // Not enough coins yet: a small wobble, nothing scary, nothing lost.
      setShort(item.id);
      timer.current = setTimeout(() => setShort(null), 650);
      return;
    }
    playSoundEffect('coin');
    burstAt(element, 'stars', 26);
    setBought(item);
    celebrateFx();
    speakFeedback('correct');
    timer.current = setTimeout(() => setBought(null), 2300);
  };

  const forSale = SHOP_ITEMS.filter((item) => !ownedItems.includes(item.id));
  const owned = SHOP_ITEMS.filter((item) => ownedItems.includes(item.id));

  return (
    <div className="relative min-h-[100dvh] bg-[#FFD9EC] pb-10" style={themeVars(1)}>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_14px_14px,rgba(240,56,123,0.13)_7px,transparent_8px)] [background-size:46px_46px]" />
      <header className="sticky top-0 z-30 flex items-center justify-between px-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <button type="button" onClick={() => router.push('/')} className="hud-button h-12 w-12" aria-label="Back"><BackIcon size={28} /></button>
        <CoinCounter />
      </header>

      <main className="relative z-10 mx-auto max-w-2xl px-3">
        <div className="flex items-end justify-center">
          <EleniCharacter pose="waving" costume={null} size="clamp(140px, 40vw, 220px)" className="-mb-3" />
          <h1 className="mb-9 -rotate-3 rounded-[1.4rem] bg-[var(--accent)] px-6 py-3 font-display text-[clamp(1.7rem,7.6vw,2.7rem)] font-bold leading-none text-white shadow-[0_7px_0_var(--accent-edge)]">Leni&apos;s Shop</h1>
        </div>

        <section aria-label="For sale" className="relative">
          <div aria-hidden="true" className="flex h-14 overflow-hidden rounded-t-[1.6rem] shadow-[0_8px_10px_rgba(90,20,70,0.22)]">
            {Array.from({ length: 11 }, (_, i) => <span key={i} className="flex-1 rounded-b-full" style={{ background: i % 2 ? '#FFFFFF' : '#F0387B' }} />)}
          </div>
          <div className="-mt-5 grid grid-cols-3 gap-x-3 gap-y-5 rounded-b-[2rem] bg-[#A8623A] px-3 pb-6 pt-11 shadow-[inset_0_10px_20px_rgba(60,20,10,0.4),0_12px_0_#7C4224] sm:grid-cols-4">
            {forSale.map((item) => {
              const affordable = coins >= item.price;
              return (
                <button key={item.id} type="button" aria-label={`${item.name}, ${item.price} coins`} onClick={(event) => buy(item, event.currentTarget)} className={`tile flex-col gap-1 px-1.5 pb-2 pt-2.5 ${short === item.id ? 'shake' : ''}`}>
                  <img src={art(item.id)} alt="" className={`aspect-square w-full object-contain ${affordable ? '' : 'opacity-55 saturate-50'}`} />
                  <span className={`flex items-center gap-1 rounded-full py-0.5 pl-1 pr-2.5 font-display text-lg font-bold ${affordable ? 'bg-[#FFE08A] text-[#7A4A00]' : 'bg-black/10 text-black/50'}`}><CoinIcon size={24} />{item.price}</span>
                  {!affordable && <span className="absolute right-1.5 top-1.5 text-[var(--ink)]/45"><LockIcon size={22} /></span>}
                </button>
              );
            })}
            {forSale.length === 0 && <p className="col-span-full py-8 text-center font-display text-2xl font-bold text-white">You bought everything!</p>}
          </div>
        </section>

        <section aria-label="Toybox" className="mt-12 rounded-[2rem] border-[9px] border-[#3B82C4] bg-[#DDF1FF] p-4 shadow-[0_10px_0_#25609B]">
          <h2 className="-mt-9 mb-3 text-center"><span className="inline-block rounded-full bg-[#3B82C4] px-6 py-2 font-display text-2xl font-bold text-white">Leni&apos;s Toybox</span></h2>
          {owned.length === 0 ? (
            <p className="py-5 text-center font-display text-lg font-semibold text-[#25609B]">Toys you buy live here. Tap them to play!</p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {owned.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Play with ${item.name}`}
                  onClick={(event) => {
                    burstAt(event.currentTarget, TRICKS[item.id] ?? 'stars', 22);
                    setPlaying((now) => ({ id: item.id, turn: now.turn + 1 }));
                  }}
                  className="grid aspect-square place-items-center"
                >
                  <motion.img
                    key={playing.id === item.id ? playing.turn : 0}
                    src={art(item.id)}
                    alt=""
                    className="h-full w-full object-contain drop-shadow-[0_6px_5px_rgba(20,60,110,0.3)]"
                    animate={playing.id === item.id ? { y: [0, -34, 0, -12, 0], rotate: [0, -14, 12, -5, 0], scale: [1, 1.14, 0.96, 1.04, 1] } : {}}
                    transition={{ duration: 0.9 }}
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      <AnimatePresence>
        {bought && (
          <motion.button
            type="button"
            aria-label={`${bought.name} is yours`}
            onClick={(event) => { burst({ kind: 'stars', x: event.clientX, y: event.clientY, count: 18 }); setBought(null); }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#5A1647]/90"
          >
            <span aria-hidden="true" className="sunburst sunburst-spin absolute left-1/2 top-1/2 h-[170vmax] w-[170vmax]" />
            <motion.img src={art(bought.id)} alt="" initial={{ scale: 0, rotate: -50 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} className="relative w-[min(66vw,20rem)]" />
            <span className="relative mt-5 font-display text-4xl font-bold text-white">{bought.name}!</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
