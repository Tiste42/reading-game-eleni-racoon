'use client';

import { useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { WORLDS } from '@/lib/constants';
import WorldBackdrop from '@/components/fx/WorldBackdrop';
import EleniCharacter from '@/components/eleni/EleniCharacter';
import { BackIcon, GearIcon, HomeIcon } from '@/components/ui/Icons';
import { GAME_ART, worldArt } from '@/lib/gameArt';
import { themeVars } from '@/lib/worldTheme';
import { useHydrated } from '@/lib/useHydrated';
import { useGameStore } from '@/lib/store';
import MusicToggle from '@/components/ui/MusicToggle';
import RhymeBeach from '@/components/game/RhymeBeach';
import SoundSorting from '@/components/game/SoundSorting';
import LetterIntro from '@/components/game/LetterIntro';
import SyllableClap from '@/components/game/SyllableClap';
import OddSoundOut from '@/components/game/OddSoundOut';
import SoundHunt from '@/components/game/SoundHunt';
import SoundSafari from '@/components/game/SoundSafari';
import LetterMatch from '@/components/game/LetterMatch';
import SoundSort from '@/components/game/SoundSort';
import LetterTrace from '@/components/game/LetterTrace';
import SurfSlide from '@/components/game/SurfSlide';
import MarketBuilder from '@/components/game/MarketBuilder';
import SailboatRace from '@/components/game/SailboatRace';
import SoundTelescope from '@/components/game/SoundTelescope';
import PlazaPuzzle from '@/components/game/PlazaPuzzle';
import PotionLab from '@/components/game/PotionLab';
import WordTowers from '@/components/game/WordTowers';
import KnightsDoors from '@/components/game/KnightsDoors';
import DragonFeed from '@/components/game/DragonFeed';
import GardenGrow from '@/components/game/GardenGrow';
import HeartWordMap from '@/components/game/HeartWordMap';
import DigraphDiscovery from '@/components/game/DigraphDiscovery';
import RuinDecoder from '@/components/game/RuinDecoder';
import TreasureMemory from '@/components/game/TreasureMemory';
import SoukSentences from '@/components/game/SoukSentences';
import StoryStroll from '@/components/game/StoryStroll';
import ComicCreator from '@/components/game/ComicCreator';
import ManateeRescue from '@/components/game/ManateeRescue';
import BeachDetective from '@/components/game/BeachDetective';
import PostcardWriter from '@/components/game/PostcardWriter';
import BossLevel from '@/components/game/BossLevel';
import GameWrapper from '@/components/game/GameWrapper';
import { WorldProvider, type NextStop } from '@/lib/WorldContext';
import { ALPHABET_PHONEMES } from '@/content/progression';
import { REQUIRED_DIGRAPHS, REQUIRED_HEART_WORDS } from '@/content/learningIntegrity';

type GameComponent = React.ComponentType<{ worldId: number; onComplete: () => void }>;

const GAME_COMPONENTS: Record<string, GameComponent> = {
  'rhyme-match': RhymeBeach,
  'syllable-clap': SyllableClap,
  'first-sound': SoundSorting,
  'odd-one-out': OddSoundOut,
  'sound-hunt': SoundHunt,
  'letter-intro': LetterIntro,
  'sound-safari': SoundSafari,
  'letter-match': LetterMatch,
  'sound-sort': SoundSort,
  'letter-trace': LetterTrace,
  'surf-slide': SurfSlide,
  'market-builder': MarketBuilder,
  'sailboat-race': SailboatRace,
  'sound-telescope': SoundTelescope,
  'plaza-puzzle': PlazaPuzzle,
  'potion-lab': PotionLab,
  'word-towers': WordTowers,
  'knights-doors': KnightsDoors,
  'dragon-feed': DragonFeed,
  'garden-grow': GardenGrow,
  'heart-word-map': HeartWordMap,
  'digraph-discovery': DigraphDiscovery,
  'ruin-decoder': RuinDecoder,
  'treasure-memory': TreasureMemory,
  'souk-sentences': SoukSentences,
  'story-stroll': StoryStroll,
  'comic-creator': ComicCreator,
  'manatee-rescue': ManateeRescue,
  'beach-detective': BeachDetective,
  'postcard-writer': PostcardWriter,
  'boss-1': BossLevel,
  'boss-2': BossLevel,
  'boss-3': BossLevel,
  'boss-4': BossLevel,
  'boss-5': BossLevel,
  'boss-6': BossLevel,
};

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const hydrated = useHydrated();
  const setCurrentWorld = useGameStore((s) => s.setCurrentWorld);
  const taughtPhonemes = useGameStore((s) => s.taughtPhonemes);
  const masteredWords = useGameStore((s) => s.masteredWords);
  const enabledContentPackIds = useGameStore((s) => s.enabledContentPackIds);
  const setContentPackEnabled = useGameStore((s) => s.setContentPackEnabled);
  const worldId = Number(params.worldId);
  const gameId = params.gameId as string;

  const world = WORLDS.find((w) => w.id === worldId);

  useEffect(() => {
    setCurrentWorld(worldId);
  }, [worldId, setCurrentWorld]);

  const handleComplete = () => {
    router.push(`/world/${worldId}`);
  };

  // The end of one game opens straight into the next, so play never stalls.
  const completedGames = useGameStore((s) => s.worldProgress[worldId]?.gamesCompleted);
  const freePlay = useGameStore((s) => s.freePlay);
  const next = useMemo<NextStop | undefined>(() => {
    if (!world) return undefined;
    const open = (id: string, name: string): NextStop => ({
      picture: GAME_ART[id], label: name, go: () => router.push(`/world/${worldId}/${id}`),
    });
    const index = world.games.findIndex((entry) => entry.id === gameId);
    if (index === -1) {
      const nextWorld = WORLDS.find((entry) => entry.id === worldId + 1);
      return nextWorld && {
        picture: worldArt(nextWorld.id), label: nextWorld.name, go: () => router.push(`/world/${nextWorld.id}`),
      };
    }
    const following = world.games[index + 1];
    if (following) return open(following.id, following.name);
    const unfinished = world.games.find((entry) => entry.id !== gameId && !completedGames?.includes(entry.id));
    return unfinished && !freePlay
      ? open(unfinished.id, unfinished.name)
      : open(world.bossGame.id, world.bossGame.name);
  }, [completedGames, freePlay, gameId, router, world, worldId]);

  if (!hydrated) {
    return <div className="min-h-[100dvh]" style={{ ...themeVars(world ? worldId : 1), background: 'var(--tray)' }} />;
  }

  const GameComponent = GAME_COMPONENTS[gameId];

  if (!GameComponent) {
    return (
      <SignPost worldId={world ? worldId : 1} title="This path is still being built!" onBack={() => router.push(world ? `/world/${worldId}` : '/')}>
        <button type="button" onClick={() => router.push(world ? `/world/${worldId}` : '/')} className="chunky chunky-accent min-h-[4.4rem] w-full px-5 text-xl">Back to the map</button>
      </SignPost>
    );
  }

  const needsDigraphs = worldId >= 6 || (worldId === 5 && gameId !== 'digraph-discovery');
  const needsHeartWords = worldId >= 6 || (worldId === 5 && ['treasure-memory', 'souk-sentences', 'boss-5'].includes(gameId));
  const requiredSounds = worldId >= 5
    ? [...ALPHABET_PHONEMES, ...(needsDigraphs ? REQUIRED_DIGRAPHS : [])]
    : [];
  const missingSounds = requiredSounds.filter((phoneme) => !taughtPhonemes.includes(phoneme));
  const missingHeartWords = needsHeartWords
    ? REQUIRED_HEART_WORDS.filter((word) => !masteredWords.includes(word))
    : [];

  if (missingSounds.length > 0 || missingHeartWords.length > 0) {
    const needsAlphabetPractice = missingSounds.some((phoneme) => ALPHABET_PHONEMES.includes(phoneme));
    const destination = needsAlphabetPractice
      ? '/world/2/letter-intro'
      : missingSounds.length > 0
        ? '/world/5/digraph-discovery'
        : '/world/5/heart-word-map';
    const destinationName = needsAlphabetPractice
      ? 'Sound Spotter'
      : missingSounds.length > 0
        ? 'Digraph Discovery'
        : 'Heart Word Map';
    const needsAlphabetPack = needsAlphabetPractice && !enabledContentPackIds.includes('alphabet-adventure');
    const handlePrerequisite = () => {
      if (needsAlphabetPack) setContentPackEnabled('alphabet-adventure', true);
      router.push(destination);
    };
    const missingLabels = missingSounds.map((phoneme) => phoneme === 'th-voiced' ? 'buzzy th' : phoneme);
    return (
      <SignPost worldId={worldId} title="Practice a few more sounds first!" onBack={handleComplete}>
        <p>This game will only use sounds and heart words that have already been taught. {destinationName} has the next practice you need.</p>
        <p className="mt-2 font-bold">Still to practice: {[...missingLabels, ...missingHeartWords].join(', ')}</p>
        {needsAlphabetPack && <p className="mt-2 font-bold text-[#B4530A]">Alphabet Adventure is off. Turn it back on to practice these letters.</p>}
        <button type="button" onClick={handlePrerequisite} className="chunky chunky-accent mt-6 min-h-[4.4rem] w-full px-5 text-xl leading-tight">
          {needsAlphabetPack ? 'Turn on Alphabet Adventure' : `Go to ${destinationName}`}
        </button>
      </SignPost>
    );
  }

  return (
    <WorldProvider worldId={worldId} gameId={gameId} next={next}>
      <div className="relative min-h-[100dvh] overflow-hidden" style={themeVars(worldId)}>
        <WorldBackdrop worldId={worldId} />
        <div className="relative z-10">
          <div className="absolute right-3 top-[max(env(safe-area-inset-top),0.75rem)] z-50 flex items-center gap-2">
            <MusicToggle className="h-11 w-11" />
            <button type="button" onClick={() => router.push('/parent')} className="hud-button h-11 w-11" aria-label="Settings">
              <GearIcon size={24} />
            </button>
            <button type="button" onClick={() => router.push('/')} className="hud-button h-11 w-11" aria-label="Home">
              <HomeIcon size={24} />
            </button>
          </div>
          <GameWrapper gameId={gameId}>
            <GameComponent key={gameId} worldId={worldId} onComplete={handleComplete} />
          </GameWrapper>
        </div>
      </div>
    </WorldProvider>
  );
}

/** A friendly stop in the road: Eleni holds up what to do instead. */
function SignPost({ worldId, title, onBack, children }: { worldId: number; title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <WorldProvider worldId={worldId} gameId="signpost">
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-5 py-20" style={themeVars(worldId)}>
        <WorldBackdrop worldId={worldId} />
        <button type="button" onClick={onBack} aria-label="Back" className="hud-button absolute left-3 top-[max(env(safe-area-inset-top),0.75rem)] z-20 h-12 w-12">
          <BackIcon size={26} />
        </button>
        <EleniCharacter pose="waving" size="clamp(150px, 42vw, 220px)" className="z-10 -mb-3" shadow={false} />
        <div className="relative z-10 w-full max-w-md rounded-[2rem] bg-[var(--tile)] px-6 pb-7 pt-6 text-center text-base text-[var(--ink)] shadow-[0_10px_0_var(--tile-edge),0_22px_34px_rgba(0,0,0,0.3)]">
          <h2 className="mb-3 font-display text-[1.7rem] font-bold leading-tight">{title}</h2>
          {children}
        </div>
      </div>
    </WorldProvider>
  );
}
