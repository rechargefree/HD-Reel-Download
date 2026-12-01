import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Sparkles, CheckCircle2, X } from 'lucide-react';
import { triggerLightningSurge } from './LightningCanvas';

type AdState = 'idle' | 'watching' | 'completed';

export function AdBanner() {
  const [adState, setAdState] = useState<AdState>('idle');
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    if (adState !== 'watching') return;

    if (secondsLeft <= 0) {
      setAdState('completed');
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [adState, secondsLeft]);

  const handleStartSponsored = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerLightningSurge(rect.left + rect.width / 2, rect.top + rect.height / 2, 0.9);
    setSecondsLeft(5);
    setAdState('watching');
  };

  const handleReset = () => {
    setAdState('idle');
    setSecondsLeft(5);
  };

  const progressPct = ((5 - secondsLeft) / 5) * 100;

  return (
    <section
      aria-label="Advertisement"
      id="ad-banner-slot"
      data-ad-slot="instareel-primary-banner"
      className="relative mt-6 w-full overflow-hidden rounded-2xl border border-sky-300/25 bg-[#0e180b]/70 px-4 py-4 shadow-[0_0_24px_-10px_rgba(56,189,248,0.28)] transition-colors duration-300 hover:border-sky-300/40 sm:px-5"
    >
      {/* Top subtle corner header */}
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-sky-200/65">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400/80 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
          Advertisement
        </span>

        {adState !== 'idle' && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Close sponsored message"
            className="rounded-md p-1 text-sky-200/55 transition-colors hover:bg-sky-400/10 hover:text-sky-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Ad script mount area / interactive sponsored space */}
      <AnimatePresence mode="wait">
        {adState === 'idle' && (
          <motion.div
            key="ad-idle"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center justify-between gap-3 rounded-xl border border-dashed border-sky-300/20 bg-[#142210]/55 px-4 py-3.5 sm:flex-row"
          >
            <div className="text-center sm:text-left">
              <p className="text-sm font-medium text-sky-50/90">
                Sponsored Space
              </p>
              <p className="mt-0.5 text-xs text-sky-100/50">
                Supports free instant HD Reel downloads
              </p>
            </div>

            <motion.button
              type="button"
              onClick={handleStartSponsored}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-sky-300/40 bg-sky-400/12 px-4 py-2 text-xs font-semibold tracking-wide text-sky-100 shadow-[0_0_18px_-4px_rgba(56,189,248,0.42)] transition-colors hover:border-sky-300/70 hover:bg-sky-400/22 hover:text-white"
            >
              <Play className="h-3.5 w-3.5 fill-sky-300 text-sky-300" />
              Watch Ad / Sponsored
            </motion.button>
          </motion.div>
        )}

        {adState === 'watching' && (
          <motion.div
            key="ad-watching"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-sky-300/30 bg-[#13200f]/80 px-4 py-3.5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">
                    Sponsored Preview Playing
                  </p>
                  <p className="text-[11px] text-sky-100/60">
                    Finishing in {secondsLeft}s...
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-sky-300/30 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
                Ad
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-sky-950/70">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.85)]"
                initial={{ width: '0%' }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        )}

        {adState === 'completed' && (
          <motion.div
            key="ad-done"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center justify-between gap-2.5 rounded-xl border border-sky-300/35 bg-sky-400/10 px-4 py-3 sm:flex-row"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-sky-100">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
              <span>Thanks for supporting free HD downloads!</span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer text-xs font-semibold text-sky-300 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              Done
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
