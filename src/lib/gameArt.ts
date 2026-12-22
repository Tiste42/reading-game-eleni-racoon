/** One picture per game, used on the world path and the "next game" button. */
const item = (name: string) => `/images/art/items/${name}.webp`;
const friend = (name: string) => `/images/art/companions/companion-${name}.webp`;
const eleni = (name: string) => `/images/art/eleni/eleni-${name}.webp`;

export const GAME_ART: Record<string, string> = {
  'rhyme-match': item('hat'),
  'syllable-clap': item('banana'),
  'first-sound': item('ball'),
  'odd-one-out': item('octopus'),
  'sound-hunt': item('fox'),
  'letter-intro': item('bird'),
  'sound-safari': item('lion'),
  'letter-match': item('apple'),
  'sound-sort': item('bus'),
  'letter-trace': item('pen'),
  'surf-slide': eleni('surfer'),
  'market-builder': item('tomato'),
  'sailboat-race': item('ship'),
  'sound-telescope': item('star'),
  'plaza-puzzle': item('sun'),
  'potion-lab': item('pot'),
  'word-towers': item('hut'),
  'knights-doors': eleni('knight'),
  'dragon-feed': friend('dragon'),
  'garden-grow': item('tree'),
  'digraph-discovery': item('fish'),
  'heart-word-map': item('kite'),
  'ruin-decoder': item('map'),
  'treasure-memory': item('lamp'),
  'souk-sentences': friend('camel'),
  'story-stroll': item('turtle'),
  'comic-creator': eleni('reading'),
  'manatee-rescue': item('manatee'),
  'beach-detective': eleni('explorer'),
  'postcard-writer': item('penguin'),
  'boss-1': friend('parrot'),
  'boss-2': friend('butterfly'),
  'boss-3': friend('dolphin'),
  'boss-4': friend('dragon'),
  'boss-5': friend('camel'),
  'boss-6': friend('manatee'),
};

const WORLD_OUTFITS: Record<number, string> = {
  1: 'sombrero', 2: 'beret', 3: 'sailor', 4: 'knight', 5: 'explorer', 6: 'surfer',
};

export const worldArt = (worldId: number) => eleni(WORLD_OUTFITS[worldId] ?? 'waving');
