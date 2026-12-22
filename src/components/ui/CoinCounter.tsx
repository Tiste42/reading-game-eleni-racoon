'use client';

import { motion } from 'framer-motion';
import { CoinIcon } from '@/components/ui/Icons';
import { useGameStore } from '@/lib/store';

export default function CoinCounter() {
  const coins = useGameStore((s) => s.coins);

  return (
    <div className="flex h-11 items-center gap-1.5 rounded-full bg-white/95 pl-1.5 pr-3.5 shadow-[0_4px_0_rgba(40,20,70,0.2)]" aria-label={`${coins} coins`}>
      <CoinIcon size={32} />
      <motion.span
        key={coins}
        initial={{ scale: 1.5 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 14 }}
        className="min-w-[1.5ch] text-center font-display text-xl font-bold text-[#8A5200]"
      >
        {coins}
      </motion.span>
    </div>
  );
}
