/** Light WebP scenes built by scripts/optimize-art.mjs. */
export const WORLD_BACKGROUNDS: Record<number, string> = {
  1: '/images/art/backgrounds/bg-mexico.webp',
  2: '/images/art/backgrounds/bg-france.webp',
  3: '/images/art/backgrounds/bg-spain.webp',
  4: '/images/art/backgrounds/bg-england.webp',
  5: '/images/art/backgrounds/bg-morocco.webp',
  6: '/images/art/backgrounds/bg-florida.webp',
};

export const HOME_BACKGROUND = '/images/art/backgrounds/bg-home.webp';

/** Where to aim a square scene when a tall phone crops its sides. */
export const WORLD_FOCUS: Record<number, string> = {
  1: '50% 50%',
  2: '72% 50%',
  3: '62% 50%',
  4: '74% 50%',
  5: '50% 50%',
  6: '52% 50%',
};
