import type { CSSProperties } from 'react';
import type { FxKind } from '@/components/fx/fx';

export interface WorldTheme {
  /** Deep colour of the answer shelf at the bottom of every game. */
  tray: string;
  trayTop: string;
  /** Main action colour and its pressed edge. */
  accent: string;
  accentEdge: string;
  /** Second colour, used for progress and highlights. */
  glow: string;
  tile: string;
  tileEdge: string;
  ink: string;
  /** Gentle scenery motion behind the game. */
  ambient: FxKind | 'papel' | 'gulls' | 'lanterns';
  /** Burst used when an answer is right. */
  win: FxKind;
}

export const WORLD_THEMES: Record<number, WorldTheme> = {
  1: { tray: '#5A1647', trayTop: '#8C2A66', accent: '#F0387B', accentEdge: '#A81550', glow: '#FFC22E', tile: '#FFF8E7', tileEdge: '#E2B478', ink: '#4A1138', ambient: 'confetti', win: 'confetti' },
  2: { tray: '#3C2A70', trayTop: '#6448AC', accent: '#8B5CF6', accentEdge: '#5B2FCB', glow: '#FF9CCB', tile: '#FFFDF8', tileEdge: '#C9B6EE', ink: '#33205F', ambient: 'petals', win: 'petals' },
  3: { tray: '#0A4672', trayTop: '#1478AE', accent: '#FF8A1F', accentEdge: '#C45A00', glow: '#FFD23F', tile: '#FFFCF0', tileEdge: '#E4BF78', ink: '#0A3657', ambient: 'bubbles', win: 'splash' },
  4: { tray: '#21403A', trayTop: '#3D6B5B', accent: '#E2542B', accentEdge: '#9C2F10', glow: '#F6BD35', tile: '#FBF6E9', tileEdge: '#BDB08C', ink: '#1C332E', ambient: 'leaves', win: 'sparks' },
  5: { tray: '#63200F', trayTop: '#9A3E1D', accent: '#0E9C97', accentEdge: '#066460', glow: '#FFBE3C', tile: '#FFF4DF', tileEdge: '#DDA264', ink: '#4F1A0C', ambient: 'dust', win: 'stars' },
  6: { tray: '#0B4650', trayTop: '#1A7C84', accent: '#FF6B61', accentEdge: '#BF3830', glow: '#FFCB4A', tile: '#FDFFF8', tileEdge: '#98D3C2', ink: '#0B3A42', ambient: 'bubbles', win: 'bubbles' },
};

export const themeFor = (worldId: number): WorldTheme => WORLD_THEMES[worldId] ?? WORLD_THEMES[1];

/** Theme as CSS variables, so shared parts restyle themselves per world. */
export function themeVars(worldId: number): CSSProperties {
  const theme = themeFor(worldId);
  return {
    '--tray': theme.tray,
    '--tray-top': theme.trayTop,
    '--accent': theme.accent,
    '--accent-edge': theme.accentEdge,
    '--glow': theme.glow,
    '--tile': theme.tile,
    '--tile-edge': theme.tileEdge,
    '--ink': theme.ink,
  } as CSSProperties;
}
