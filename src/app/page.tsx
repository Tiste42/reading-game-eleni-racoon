'use client';

import { useEffect, useState } from 'react';
import TitleScreen from '@/components/home/TitleScreen';
import WorldMap from '@/components/home/WorldMap';
import { unlockAudio } from '@/lib/audio';
import { useGameStore } from '@/lib/store';

const SEEN = 'titleSeen';

export default function HomePage() {
  // Decided after mount: the server cannot know whether she has already pressed Play.
  const [view, setView] = useState<'wait' | 'title' | 'map'>('wait');
  const setCurrentWorld = useGameStore((state) => state.setCurrentWorld);

  useEffect(() => {
    unlockAudio();
    setCurrentWorld(0);
    setView(sessionStorage.getItem(SEEN) ? 'map' : 'title');
  }, [setCurrentWorld]);

  if (view === 'wait') return <div className="min-h-[100dvh] bg-[#BFE3EE]" />;
  if (view === 'map') {
    return <WorldMap onTitle={() => { sessionStorage.removeItem(SEEN); window.scrollTo(0, 0); setView('title'); }} />;
  }
  return (
    <TitleScreen
      onStart={() => {
        unlockAudio();
        sessionStorage.setItem(SEEN, '1');
        setView('map');
      }}
    />
  );
}
