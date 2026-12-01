import { useEffect, useRef } from 'react';

interface AdBannerProps {
  videoUrl?: string;
}

export function AdBanner({ videoUrl }: AdBannerProps) {
  const adContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (videoUrl || !adContainerRef.current) return;
    const container = adContainerRef.current;
    container.innerHTML = '';

    const confScript = document.createElement('script');
    confScript.type = 'text/javascript';
    confScript.innerHTML = `
      atOptions = {
        'key' : 'd8aae7036f099a6dab65bbf6c060f1ab',
        'format' : 'iframe',
        'height' : 250,
        'width' : 300,
        'params' : {}
      };
    `;

    const invokeScript = document.createElement('script');
    invokeScript.type = 'text/javascript';
    invokeScript.src = 'https://bicea.org/22/d8aae7036f099a6dab65bbf6c060f1ab';
    invokeScript.setAttribute('data-cfasync', 'false');

    container.appendChild(confScript);
    container.appendChild(invokeScript);
  }, [videoUrl]);

  if (videoUrl) {
    return (
      <div className="mt-4 overflow-hidden rounded-2xl border border-sky-300/30 bg-slate-950/80 p-2 shadow-lg">
        <video
          key={videoUrl}
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          className="mx-auto max-h-[420px] w-full rounded-xl bg-black object-contain"
        />
      </div>
    );
  }

  return (
    <div className="mt-4 flex min-h-[260px] items-center justify-center rounded-2xl border border-sky-300/20 bg-slate-950/60 p-2">
      <div ref={adContainerRef} className="flex justify-center" />
    </div>
  );
}
