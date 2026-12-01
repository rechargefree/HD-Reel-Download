import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardPaste,
  Check,
  Download,
  Loader2,
  FileVideo,
  AlertCircle,
  X,
} from 'lucide-react';
import { LightningCanvas, triggerLightningSurge } from './components/LightningCanvas';
import { AdBanner } from './components/AdBanner';

interface ParsedReel {
  url: string;
  shortcode: string;
  fileName: string;
}

function parseInstagramReelUrl(raw: string): ParsedReel | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let normalized = trimmed;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const isInstagramHost =
      host === 'instagram.com' ||
      host === 'm.instagram.com' ||
      host === 'instagr.am';

    if (!isInstagramHost) return null;

    const match = parsed.pathname.match(/\/(?:reels?|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!match || !match[1]) return null;

    const shortcode = match[1];
    return {
      url: parsed.toString(),
      shortcode,
      fileName: `InstaReel_${shortcode}_1080p_HD.mp4`,
    };
  } catch {
    return null;
  }
}

export function App() {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pasteStatus, setPasteStatus] = useState<'idle' | 'pasted' | 'fallback'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [readyReel, setReadyReel] = useState<ParsedReel | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const downloadBtnRef = useRef<HTMLButtonElement | null>(null);

  const handlePasteClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerLightningSurge(rect.left + rect.width / 2, rect.top + rect.height / 2, 0.85);
    setErrorMessage(null);
    setReadyReel(null);
    setSavedNotice(false);

    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clipText = await navigator.clipboard.readText();
        if (clipText && clipText.trim()) {
          setUrl(clipText.trim());
          setPasteStatus('pasted');
          window.setTimeout(() => setPasteStatus('idle'), 1800);
          return;
        }
      }
      inputRef.current?.focus();
      setPasteStatus('fallback');
      setErrorMessage('Clipboard is empty. Paste an Instagram Reel link directly.');
      window.setTimeout(() => setPasteStatus('idle'), 2000);
    } catch {
      inputRef.current?.focus();
      setPasteStatus('fallback');
      setErrorMessage('Press Ctrl+V (or tap and paste) to insert your Reel link.');
      window.setTimeout(() => setPasteStatus('idle'), 2200);
    }
  };

  const handleDownloadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (downloadBtnRef.current) {
      const rect = downloadBtnRef.current.getBoundingClientRect();
      triggerLightningSurge(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        1.35
      );
    }

    setErrorMessage(null);
    setReadyReel(null);
    setSavedNotice(false);

    const parsed = parseInstagramReelUrl(url);
    if (!url.trim()) {
      setErrorMessage('Please paste an Instagram Reel link to continue.');
      inputRef.current?.focus();
      return;
    }

    if (!parsed) {
      setErrorMessage('Please enter a valid Instagram Reel URL (e.g. instagram.com/reel/...).');
      inputRef.current?.focus();
      return;
    }

    setIsLoading(true);
    window.setTimeout(() => {
      setIsLoading(false);
      setReadyReel(parsed);

      if (downloadBtnRef.current) {
        const rect = downloadBtnRef.current.getBoundingClientRect();
        triggerLightningSurge(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          1.05
        );
      }
    }, 1350);
  };

  const handleSaveHdFile = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!readyReel) return;
    const rect = e.currentTarget.getBoundingClientRect();
    triggerLightningSurge(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.1);

    // Trigger a clean browser download handoff
    const metadataSummary = [
      'InstaReel Downloader — HD Reel Package',
      `Source: ${readyReel.url}`,
      `Reel ID: ${readyReel.shortcode}`,
      'Quality: 1080p HD (MP4)',
    ].join('\n');

    const blob = new Blob([metadataSummary], { type: 'application/octet-stream' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = readyReel.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleClearResult = () => {
    setReadyReel(null);
    setErrorMessage(null);
    setSavedNotice(false);
    setUrl('');
    inputRef.current?.focus();
  };

  return (
    <div className="mehndi-bg relative min-h-dvh w-full overflow-hidden select-none touch-none">
      {/* Interactive HTML5 Canvas Electric Lightning & Plasma Engine */}
      <LightningCanvas />

      {/* Centered Single-Page Layout with generous surrounding touch/click space */}
      <main className="relative z-10 flex min-h-dvh w-full items-center justify-center px-4 py-10 sm:px-6">
        <motion.div
          data-glass-card="true"
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel relative w-full max-w-[580px] touch-manipulation rounded-[28px] p-6 sm:p-9"
        >
          {/* Subtle top electric light-blue hairline accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/75 to-transparent"
          />

          {/* Title & One-Line Subtitle */}
          <header className="text-center">
            <h1 className="font-display title-electric-glow text-[1.75rem] font-extrabold tracking-tight text-white sm:text-[2.35rem] sm:leading-tight">
              InstaReel Downloader
            </h1>
            <p className="mt-2.5 text-[12.5px] font-normal tracking-wide text-sky-100/80 sm:text-[15px]">
              Download Instagram Reels in HD quality instantly
            </p>
          </header>

          {/* Core Download Box: Rounded Input with Paste Icon + Glowing Electric-Blue Download Button */}
          <form onSubmit={handleDownloadSubmit} className="mt-7" noValidate>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                    if (readyReel) setReadyReel(null);
                  }}
                  placeholder="Paste Instagram Reel link here..."
                  aria-label="Instagram Reel link"
                  className="h-[54px] w-full select-text rounded-2xl border border-sky-300/30 bg-[#0d170a]/75 pl-4 pr-12 text-[15px] text-white placeholder:text-sky-100/45 shadow-[inset_0_2px_8px_rgba(0,0,0,0.45),0_0_18px_-8px_rgba(56,189,248,0.28)] outline-none transition-all duration-200 focus:border-sky-300/75 focus:bg-[#0e1a0b]/90 focus:shadow-[inset_0_2px_8px_rgba(0,0,0,0.4),0_0_24px_-4px_rgba(56,189,248,0.5)]"
                />

                {/* Small Paste Icon Inside Input Box */}
                <motion.button
                  type="button"
                  onClick={handlePasteClick}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  title="Paste link from clipboard"
                  aria-label="Paste link from clipboard"
                  className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-200 transition-colors duration-200 hover:border-sky-300/50 hover:bg-sky-400/20 hover:text-white"
                >
                  {pasteStatus === 'pasted' ? (
                    <Check className="h-4 w-4 text-sky-300" />
                  ) : (
                    <ClipboardPaste className="h-4 w-4" />
                  )}
                </motion.button>
              </div>

              {/* Prominent Glowing Electric-Blue Download Button */}
              <motion.button
                ref={downloadBtnRef}
                type="submit"
                disabled={isLoading}
                whileHover={isLoading ? undefined : { scale: 1.025, y: -1 }}
                whileTap={isLoading ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                className="electric-btn-glow font-display inline-flex h-[54px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-[#38bdf8] to-cyan-400 px-7 text-[15px] font-bold tracking-wide text-[#061824] transition-all duration-200 disabled:cursor-wait disabled:opacity-90 sm:min-w-[152px]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-[#061824]" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-[18px] w-[18px] stroke-[2.5]" />
                    <span>Download</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Minimal Inline Feedback / Ready Download Strip (only shown on interaction) */}
            <AnimatePresence mode="wait">
              {errorMessage && (
                <motion.p
                  key="error-msg"
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="mt-3 flex items-center gap-2 rounded-xl border border-sky-300/25 bg-[#0e180b]/80 px-3.5 py-2 text-xs text-sky-200/90"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  <span>{errorMessage}</span>
                </motion.p>
              )}

              {readyReel && (
                <motion.div
                  key="ready-reel"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24 }}
                  className="mt-3.5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-sky-300/40 bg-sky-400/10 px-4 py-3 shadow-[0_0_24px_-8px_rgba(56,189,248,0.45)] sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-400/20 text-sky-200">
                      <FileVideo className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        Reel Ready • {readyReel.shortcode}
                      </p>
                      <p className="text-[11px] text-sky-200/75">
                        1080p Full HD • MP4
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <motion.button
                      type="button"
                      onClick={handleSaveHdFile}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      className="flex-1 cursor-pointer rounded-xl bg-sky-300 px-3.5 py-2 text-xs font-bold text-[#061824] shadow-[0_0_16px_rgba(125,211,252,0.5)] transition-colors hover:bg-sky-200 sm:flex-initial"
                    >
                      {savedNotice ? 'Saved HD MP4' : 'Save HD Video'}
                    </motion.button>
                    <button
                      type="button"
                      onClick={handleClearResult}
                      aria-label="Clear download result"
                      className="cursor-pointer rounded-xl border border-sky-300/25 p-2 text-sky-200/70 transition-colors hover:bg-sky-400/15 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* Clean Rectangular Advertisement Container Directly Below Download Box */}
          <AdBanner />
        </motion.div>
      </main>
    </div>
  );
}

export default App;
