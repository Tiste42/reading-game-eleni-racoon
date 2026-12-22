'use client';

import { motion } from 'framer-motion';
import CelebrationOverlay from '@/components/ui/CelebrationOverlay';
import { BackIcon, SpeakerIcon, StarIcon } from '@/components/ui/Icons';
import { useWorldContext } from '@/lib/WorldContext';
import { themeVars } from '@/lib/worldTheme';

interface Props {
  onBack: () => void;
  onReplay?: () => void;
  /** Completed rounds (0-based current round) and total rounds. */
  round: number;
  totalRounds: number;
  complete?: boolean;
  /** Reward shown at the end; the game itself awards it. */
  coins?: number;
  /** Words practised, shown at the end for one more listen. */
  words?: string[];
  message?: string;
  companion?: string;
  children: React.ReactNode;
}

/**
 * Shared frame for every game: a slim control row, one star per round, and the
 * scene underneath. The game supplies a <Scene> and usually a <Tray>.
 */
export default function GameShell({
  onBack, onReplay, round, totalRounds, complete = false, coins = 10, words, message, companion, children,
}: Props) {
  const { worldId } = useWorldContext();
  const completed = complete ? totalRounds : Math.max(0, Math.min(round, totalRounds));

  return (
    <div className="relative flex min-h-[100dvh] flex-col" style={themeVars(worldId)}>
      <header className="game-header relative z-20 px-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="flex h-12 items-center gap-2 pr-[152px]">
          <button type="button" onClick={onBack} aria-label="Back" className="hud-button h-12 w-12">
            <BackIcon size={26} />
          </button>
          {onReplay && (
            <button type="button" onClick={onReplay} aria-label="Hear the directions again" className="hud-button h-12 w-[4.25rem]">
              <SpeakerIcon size={30} />
            </button>
          )}
        </div>
        {/* One star per solved round. Never hints at which answer to choose. */}
        <div
          role="progressbar"
          aria-label="Adventure progress"
          aria-valuemin={0}
          aria-valuemax={totalRounds}
          aria-valuenow={completed}
          className="game-progress mx-auto mt-2 flex h-9 w-full max-w-md items-center justify-between rounded-full bg-[var(--tray)]/80 px-3 shadow-[inset_0_2px_4px_rgba(0,0,0,0.35)]"
        >
          {Array.from({ length: totalRounds }, (_, index) => {
            const earned = index < completed;
            return (
              <motion.span
                key={index}
                aria-hidden="true"
                className={earned ? 'text-[var(--glow)]' : 'text-white/25'}
                initial={false}
                animate={earned ? { scale: [1, 1.7, 1], rotate: [0, 72, 72] } : { scale: 1, rotate: 0 }}
                transition={{ duration: 0.5 }}
              >
                <StarIcon size={totalRounds > 8 ? 20 : 25} />
              </motion.span>
            );
          })}
        </div>
      </header>

      <main className="game-main game-split relative z-10 flex flex-1 flex-col">{children}</main>

      <CelebrationOverlay
        show={complete}
        onMap={onBack}
        total={totalRounds}
        coins={coins}
        words={words}
        message={message}
        companion={companion}
      />
    </div>
  );
}
