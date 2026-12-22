'use client';

import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import WordCard from '@/components/ui/WordCard';
import { CoinIcon, HeartIcon, MapIcon, PlayIcon, StarIcon } from '@/components/ui/Icons';
import { celebrateFx } from '@/components/fx/fx';
import { useWorldContext } from '@/lib/WorldContext';
import { HEART_WORDS } from '@/content/learningIntegrity';
import { playSoundEffect } from '@/lib/audio';
import { speakClip, speakWord } from '@/lib/speech';

/** Heart words have no picture to show. */
const HEART = new Set<string>(HEART_WORDS.map((entry) => entry.word));

interface CelebrationOverlayProps {
  show: boolean;
  onMap: () => void;
  total: number;
  coins: number;
  /** Words met in this game. Tap one to hear it again. */
  words?: string[];
  message?: string;
  /** Companion art unlocked by a boss. */
  companion?: string;
}

/**
 * The end of a game is a doorway, not a wall: she sees what she practised and one
 * big button carries her straight into the next game.
 */
export default function CelebrationOverlay({ show, onMap, total, coins, words = [], message, companion }: CelebrationOverlayProps) {
  const { next } = useWorldContext();
  const calm = useReducedMotion();

  useEffect(() => {
    if (!show) return;
    playSoundEffect('celebrate');
    celebrateFx();
    const again = setTimeout(celebrateFx, 900);
    const voice = setTimeout(() => { void speakClip(companion ? 'new-companion' : 'you-did-it'); }, 700);
    return () => { clearTimeout(again); clearTimeout(voice); };
  }, [show, companion]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden px-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-[var(--tray)]/90" />
          <div aria-hidden="true" className={`sunburst absolute left-1/2 top-[34%] h-[170vmax] w-[170vmax] ${calm ? '' : 'sunburst-spin'}`} />

          <motion.div
            className="relative flex items-end"
            initial={{ y: 120, scale: 0.6 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 15 }}
          >
            <EleniCharacter pose="celebrating" costume={null} size="min(46vw, 28vh, 260px)" />
            {companion && (
              <motion.img
                src={`/images/art/companions/companion-${companion}.webp`}
                alt={companion}
                className="-ml-6 h-[min(34vw,20vh,190px)] w-auto"
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.5, type: 'spring', stiffness: 220, damping: 11 }}
              />
            )}
          </motion.div>

          <motion.div
            className="relative -mt-3 w-full max-w-sm rounded-[2rem] bg-[var(--tile)] px-5 pb-5 pt-6 text-center shadow-[0_10px_0_var(--tile-edge),0_24px_50px_rgba(0,0,0,0.35)]"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.12, type: 'spring', stiffness: 260, damping: 20 }}
          >
            <div className="absolute inset-x-0 -top-7 flex justify-center gap-1 text-[var(--glow)]" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="drop-shadow-[0_4px_0_rgba(0,0,0,0.22)]"
                  style={{ marginTop: i === 1 ? -14 : 0 }}
                  initial={{ scale: 0, rotate: -120 }}
                  animate={{ scale: 1, rotate: i === 0 ? -12 : i === 2 ? 12 : 0 }}
                  transition={{ delay: 0.35 + i * 0.16, type: 'spring', stiffness: 320, damping: 12 }}
                >
                  <StarIcon size={i === 1 ? 62 : 48} />
                </motion.span>
              ))}
            </div>

            {message && <p className="mt-3 font-display text-2xl font-bold leading-tight text-[var(--ink)]">{message}</p>}
            <div className={`flex items-center justify-center gap-3 font-display text-[var(--ink)] ${message ? 'mt-1' : 'mt-4'}`}>
              <span className="flex items-center gap-1.5 text-2xl font-bold"><CoinIcon size={30} />+{coins}</span>
              <span className="text-sm font-semibold opacity-60">{total} / {total} complete</span>
            </div>

            {words.length > 0 && (
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {words.slice(0, 6).map((word, i) => (
                  <motion.li key={word} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 0.08, type: 'spring', stiffness: 320, damping: 16 }}>
                    <button
                      type="button"
                      onClick={() => speakWord(word)}
                      className="flex w-[4.7rem] flex-col items-center rounded-2xl bg-black/[0.045] px-1 pb-1 pt-1.5"
                    >
                      {HEART.has(word) ? <span className="grid h-11 place-items-center text-[#F0387B]"><HeartIcon size={34} /></span> : <WordCard word={word} size={44} />}
                      <span className="font-display text-base font-bold leading-tight text-[var(--ink)]">{word}</span>
                    </button>
                  </motion.li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex items-stretch gap-3">
              <button type="button" onClick={onMap} aria-label="Back to the map" className="chunky chunky-plain h-[4.5rem] w-[4.5rem] shrink-0">
                <MapIcon size={34} />
              </button>
              <button type="button" onClick={next ? next.go : onMap} className="chunky chunky-accent chunky-invite h-[4.5rem] min-w-0 flex-1 gap-2 px-2.5 text-[1.05rem] sm:text-xl">
                {next && (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/90 p-1.5">
                    <img src={next.picture} alt="" className="h-full w-full object-contain" />
                  </span>
                )}
                <span className="line-clamp-3 min-w-0 text-left leading-[1.05]">{next ? next.label : 'Keep going'}</span>
                <PlayIcon size={22} className="shrink-0" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
