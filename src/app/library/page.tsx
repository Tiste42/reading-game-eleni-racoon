'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import MusicToggle from '@/components/ui/MusicToggle';
import { BackIcon, PlayIcon } from '@/components/ui/Icons';
import { BOOKS, getBookCoverPath } from '@/lib/books';

export default function LibraryPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen px-4 py-6 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[#F4DDB4]" />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0_168px,rgba(148,88,38,0.28)_168px_180px)]" />
      </div>

      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => router.push('/')} className="hud-button h-12 w-12" aria-label="Back to map"><BackIcon size={28} /></button>
          <img src="/images/art/eleni/eleni-reading.webp" alt="" className="h-16 w-16 object-contain" />
          <h1 className="font-display whitespace-nowrap text-[1.35rem] font-bold leading-tight sm:text-3xl text-[#6B3A12]">Leni&apos;s Library</h1>
        </div>
        <MusicToggle className="h-11 w-11" />
      </div>

      {/* Book grid */}
      <div className="max-w-lg mx-auto space-y-6 relative z-10">
        {BOOKS.length === 0 ? (
          <div className="text-center py-20">
            <span className="text-6xl block mb-4">📚</span>
            <p className="text-lg font-[Nunito] text-amber-700">
              Books coming soon!
            </p>
          </div>
        ) : (
          BOOKS.map((book, index) => (
            <motion.div
              key={book.id}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.15, type: 'spring' }}
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push(`/library/${book.id}`)}
                className={`w-full rounded-3xl overflow-hidden shadow-xl bg-gradient-to-br ${book.bgColor} text-left`}
              >
                {/* Cover image */}
                <div className="w-full aspect-[4/3] relative">
                  <img
                    src={getBookCoverPath(book)}
                    alt={book.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>

                {/* Info bar */}
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <span className="text-lg font-bold font-[Fredoka] text-white block">
                      {book.title}
                    </span>
                    <span className="text-sm font-[Nunito] text-white/70">
                      by {book.author} · {book.pageCount} pages
                    </span>
                  </div>
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-[#C2571B]"><PlayIcon size={32} /></span>
                </div>
              </motion.button>

              {/* Video reading card */}
              {book.videoUrl && (
                <a
                  href={book.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block w-full rounded-2xl overflow-hidden shadow-lg bg-gradient-to-r from-indigo-500 to-purple-500 active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-center gap-3 p-3">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
                      <PlayIcon size={26} />
                    </div>
                    <div>
                      <span className="text-sm font-bold font-[Fredoka] text-white block">
                        Watch the Author Read It
                      </span>
                      <span className="text-xs font-[Nunito] text-white/70">
                        Video reading by {book.author}
                      </span>
                    </div>
                  </div>
                </a>
              )}

              {/* Amazon link */}
              {book.amazonUrl && (
                <div className="text-center mt-2">
                  <a
                    href={book.amazonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-[Nunito] text-amber-700 underline underline-offset-2 hover:text-amber-900"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Get on Amazon
                  </a>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
