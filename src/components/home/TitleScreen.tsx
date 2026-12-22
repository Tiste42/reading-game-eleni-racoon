'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import MusicToggle from '@/components/ui/MusicToggle';
import { GearIcon, PlayIcon } from '@/components/ui/Icons';
import { themeVars } from '@/lib/worldTheme';
import { HOME_BACKGROUND } from '@/lib/worldBackgrounds';

const COLORS = ['#F0387B', '#FF8A1F', '#2BB673', '#1E9BD7', '#8B5CF6'];

/** Two passes: every white outline first, then every colour, so letters never cut into each other. */
function Lettering({ text, from, className }: { text: string; from: number; className: string }) {
  return (
    <span aria-hidden="true" className={`relative flex justify-center ${className}`}>
      {(['outline', 'fill'] as const).map((layer) => (
        <span key={layer} className={layer === 'fill' ? 'absolute inset-0 flex justify-center' : 'flex justify-center'}>
          {[...text].map((letter, i) => (
            <motion.span
              key={i}
              className={`title-letter title-${layer} font-display font-bold leading-none`}
              style={{ color: layer === 'fill' ? COLORS[(i + from) % COLORS.length] : '#fff', rotate: `${((i * 37) % 9) - 4}deg` }}
              initial={{ y: -160, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.05 * (i + from), type: 'spring', stiffness: 260, damping: 13 }}
            >
              {letter === ' ' ? '\u00A0' : letter}
            </motion.span>
          ))}
        </span>
      ))}
    </span>
  );
}

export default function TitleScreen({ onStart }: { onStart: () => void }) {
  const router = useRouter();
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center overflow-hidden px-4" style={themeVars(1)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img src={HOME_BACKGROUND} alt="" className="backdrop-drift absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 60%' }} />
        {[14, 27, 9].map((top, i) => (
          <span key={top} className="cloud" style={{ top: `${top}%`, animationDuration: `${46 + i * 17}s`, animationDelay: `${-i * 21}s`, scale: `${0.7 + i * 0.25}` }} />
        ))}
      </div>

      <div className="absolute right-3 top-[max(env(safe-area-inset-top),0.75rem)] z-20 flex gap-2">
        <MusicToggle className="h-11 w-11" />
        <button type="button" onClick={() => router.push('/parent')} className="hud-button h-11 w-11" aria-label="Settings"><GearIcon size={24} /></button>
      </div>

      <h1 className="relative z-10 mt-[max(11dvh,4.75rem)]" aria-label="Eleni's Sound Safari">
        <Lettering text="Eleni's" from={0} className="text-[clamp(4.4rem,22vw,8.4rem)]" />
        <Lettering text="Sound Safari" from={7} className="mt-1 text-[clamp(2.5rem,12.4vw,4.8rem)]" />
      </h1>

      <div className="relative z-10 mt-auto flex flex-col items-center pb-[max(env(safe-area-inset-bottom),1.75rem)]">
        <motion.div initial={{ y: 300 }} animate={{ y: 0 }} transition={{ delay: 0.45, type: 'spring', stiffness: 170, damping: 15 }}>
          <EleniCharacter pose="waving" costume={null} size="min(78vw, 46dvh, 460px)" className="-mb-4" />
        </motion.div>
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.85, type: 'spring', stiffness: 280, damping: 14 }}>
          <button type="button" onClick={onStart} className="chunky chunky-accent chunky-invite h-[5.6rem] gap-3 px-12 text-[2.4rem]">
            <PlayIcon size={44} />
            Play!
          </button>
        </motion.div>
      </div>
    </div>
  );
}
