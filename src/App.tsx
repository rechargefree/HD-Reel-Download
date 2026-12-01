import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardPaste, Check, Download, Loader2, FileVideo, AlertCircle, X } from 'lucide-react';
import { LightningCanvas, triggerLightningSurge } from './components/LightningCanvas';
import { AdBanner } from './components/AdBanner';

interface ParsedReel {
  url: string;
  shortcode: string;
  fileName: string;
  videoUrl?: string;
}

function parseInstagramReelUrl(raw: string): ParsedReel | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host !== 'instagram.com' && !host.endsWith('.instagram.com') && host !== 'instagr.am') return null;
    const match = parsed.pathname.match(/\/(?:reels?|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!match || !match[1]) return null;
    const shortcode = match[1];
    return { url: parsed.toString(), shortcode, fileName: `InstaReel_${shortcode}_1080p_HD.mp4` };
  } catch {
    return null;
  }
}

export function App() {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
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
    } catch {}
    setPasteStatus('fallback');
    inputRef.current?.focus();
    window.setTimeout(() => setPasteStatus('idle'), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSavedNotice(false);
    if (!url.trim()) {
      setErrorMessage('Please paste an Instagram Reel link to continue.');
      inputRef.current?.focus();
      return;
    }
    const parsed = parseInstagramReelUrl(url);
    if (!parsed) {
      setErrorMessage('Please enter a valid Instagram Reel URL (e.g. instagram.com/reel/...).');
      inputRef.current?.focus();
      return;
    }
    setIsLoading(true);
    setReadyReel(null);
    try {
      const response = await fetch('/api/reel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: parsed.url }),
      });
      const data = await response.json();
      if (!response.ok || !data.videoUrl) {
        setErrorMessage(data.error || 'Failed to fetch Reel. Ensure the account is public.');
        setIsLoading(false);
        return;
      }
      setReadyReel({ ...parsed, videoUrl: data.videoUrl, fileName: data.fileName || parsed.fileName });
      if (downloadBtnRef.current) {
        const rect = downloadBtnRef.current.getBoundingClientRect();
        triggerLightningSurge(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.05);
      }
    } catch {
      setErrorMessage('Network error while fetching video. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveHdFile = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!readyReel || !readyReel.videoUrl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    triggerLightningSurge(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.1);
    setIsDownloading(true);
    try {
      const res = await fetch(readyReel.videoUrl);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = readyReel.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      setSavedNotice(true);
    } catch {
      window.open(readyReel.videoUrl, '_blank', 'noopener,noreferrer');
      setSavedNotice(true);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleClearResult = () => {
    setReadyReel(null);
    setSavedNotice(false);
    setUrl('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#060b14] text-white selection:bg-sky-400 selection:text-slate-950">
      <LightningCanvas />
      <main className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full rounded-3xl border border-sky-400/20 bg-[#0b1322]/80 p-6 shadow-[0_0_50px_-12px_rgba(56,189,248,0.28)] backdrop-blur-xl sm:p-8"
        >
          <div className="mb-6 text-center">
            <h1 className="bg-gradient-to-r from-white via-sky-200 to-sky-400 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
              InstaReel Downloader
            </h1>
            <p className="mt-1.5 text-xs text-sky-200/70 sm:text-sm">
              Download Instagram Reels in 1080p Full HD • No Watermark
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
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
              <motion.button
                type="button"
                onClick={handlePasteClick}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                title="Paste link from clipboard"
                aria-label="Paste link from clipboard"
                className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-200 transition-colors duration-200 hover:border-sky-300/50 hover:bg-sky-400/20 hover:text-white"
              >
                {pasteStatus === 'pasted' ? <Check className="h-4 w-4 text-sky-300" /> : <ClipboardPaste className="h-4 w-4" />}
              </motion.button>
            </div>
            <motion.button
              ref={downloadBtnRef}
              type="submit"
              disabled={isLoading}
              whileHover={isLoading ? undefined : { scale: 1.025, y: -1 }}
              whileTap={isLoading ? undefined : { scale: 0.97 }}
              className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-sky-400 text-[15px] font-bold text-slate-950 shadow-[0_0_25px_rgba(56,189,248,0.45)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Fetching HD Reel...</span>
                </>
              ) : (
                <>
                  <Download className="h-5 w-5" />
                  <span>Download HD Reel</span>
                </>
              )}
            </motion.button>
            <AnimatePresence>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}
              {readyReel && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-sky-300/30 bg-sky-400/10 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
                      <FileVideo className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">Reel Ready • {readyReel.shortcode}</p>
                      <p className="text-[11px] text-sky-200/75">1080p Full HD • MP4</p>
                    </div>
                  </div>
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <motion.button
                      type="button"
                      disabled={isDownloading}
                      onClick={handleSaveHdFile}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      className="flex-1 cursor-pointer rounded-xl bg-sky-300 px-3.5 py-2 text-xs font-bold text-[#061824] shadow-[0_0_16px_rgba(125,211,252,0.5)] transition-colors hover:bg-sky-200 sm:flex-initial"
                    >
                      {isDownloading ? 'Saving...' : savedNotice ? 'Saved HD MP4' : 'Save HD Video'}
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
          <AdBanner videoUrl={readyReel?.videoUrl} />
        </motion.div>
      </main>
    </div>
  );
}

export default App;
