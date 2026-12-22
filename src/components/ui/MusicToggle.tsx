'use client';

import { MusicIcon } from '@/components/ui/Icons';
import { useGameStore } from '@/lib/store';
import { startBackgroundMusic, stopBackgroundMusic } from '@/lib/audio';

export default function MusicToggle({ className = 'h-11 w-11' }: { className?: string }) {
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const currentWorld = useGameStore((s) => s.currentWorld);

  const handleToggle = () => {
    // Start inside the trusted tap. On iPhone/iPad, waiting for the React
    // effect can move play() outside the gesture and leave the toggle silent.
    if (musicEnabled) {
      stopBackgroundMusic();
    } else {
      startBackgroundMusic(currentWorld >= 1 && currentWorld <= 6 ? `world-${currentWorld}` : 'menu');
    }
    toggleMusic();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`hud-button relative ${className}`}
      aria-label={musicEnabled ? 'Turn off music' : 'Turn on music'}
    >
      <MusicIcon size={22} />
      {!musicEnabled && (
        <span aria-hidden="true" className="absolute h-1 w-[62%] rotate-45 rounded-full bg-[#E5384F] ring-2 ring-white" />
      )}
    </button>
  );
}
