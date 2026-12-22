'use client';

import { useState } from 'react';
import { getIcon } from '@/lib/wordIcons';
import { ITEM_ART } from '@/lib/itemArt';

interface Props {
  word: string;
  /** Pixel size, or 'fill' to take the size of the parent. */
  size?: number | 'fill';
  className?: string;
}

/**
 * Picture for a word: die-cut art when available, emoji fallback otherwise.
 * Always render word pictures through this component so art upgrades apply everywhere.
 */
export default function WordCard({ word, size = 64, className = '' }: Props) {
  const key = word.toLowerCase();
  const [imgFailed, setImgFailed] = useState<string | null>(null);
  const box = size === 'fill' ? '100%' : size;

  if (!ITEM_ART.has(key) || imgFailed === key) {
    return (
      <span
        data-picture-word={key}
        className={`inline-flex select-none items-center justify-center ${className}`}
        style={{ fontSize: size === 'fill' ? '3.4rem' : size * 0.78, lineHeight: 1, width: box, height: box }}
        role="img"
        aria-label={word}
      >
        {getIcon(key)}
      </span>
    );
  }

  return (
    <img
      data-picture-word={key}
      src={`/images/art/items/${key}.webp`}
      alt={word}
      draggable={false}
      className={`select-none object-contain drop-shadow-[0_4px_5px_rgba(0,0,0,0.18)] ${className}`}
      style={{ width: box, height: box }}
      onError={() => setImgFailed(key)}
    />
  );
}
