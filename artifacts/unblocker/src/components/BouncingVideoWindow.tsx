import { useEffect, useRef, type RefObject } from "react";

// The forced video shown as a single fake browser window that drifts across the
// screen and bounces off every edge, like the classic "you are an idiot" prank /
// a DVD screensaver.
export function BouncingVideoWindow({
  src,
  caption,
  videoRef,
}: {
  src: string;
  caption: string | null;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const winRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = winRef.current;
    if (!el) return;

    let x = Math.random() * Math.max(1, window.innerWidth - el.offsetWidth);
    let y = Math.random() * Math.max(1, window.innerHeight - el.offsetHeight);
    let vx = 2.6 * (Math.random() < 0.5 ? -1 : 1);
    let vy = 2.1 * (Math.random() < 0.5 ? -1 : 1);
    let raf = 0;

    const step = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = el.offsetWidth;
      const h = el.offsetHeight;

      x += vx;
      y += vy;

      if (x <= 0) {
        x = 0;
        vx = Math.abs(vx);
      } else if (x + w >= vw) {
        x = vw - w;
        vx = -Math.abs(vx);
      }
      if (y <= 0) {
        y = 0;
        vy = Math.abs(vy);
      } else if (y + h >= vh) {
        y = vh - h;
        vy = -Math.abs(vy);
      }

      el.style.transform = `translate(${x}px, ${y}px)`;
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={winRef}
      className="pointer-events-none absolute top-0 left-0 w-[min(440px,82vw)] overflow-hidden rounded-md border border-[#c8c8c8] bg-white shadow-2xl will-change-transform"
      data-testid="forced-video-window"
    >
      {/* Fake window title bar */}
      <div className="flex items-center justify-between bg-[#f1f1f1] px-2 py-1 text-[11px] text-[#444]">
        <span className="truncate">Untitled - Personal - Microsoft Edge</span>
        <div className="flex items-center gap-2 text-[#999]">
          <span>&#8211;</span>
          <span>&#9744;</span>
          <span>&#10005;</span>
        </div>
      </div>
      {/* Fake address bar */}
      <div className="truncate border-b border-[#e5e5e5] bg-white px-2 py-1 text-[11px] text-[#666]">
        https://www.youareanidiot.cc/lol.html
      </div>
      {/* Body */}
      <div className="bg-black">
        <video
          ref={videoRef}
          src={src}
          className="block max-h-[52vh] w-full object-contain"
          autoPlay
          loop
          playsInline
          data-testid="forced-video"
        />
        {caption && caption.trim() && (
          <p
            className="px-3 py-3 text-center text-xl font-black uppercase tracking-wide text-[#f97316] sm:text-2xl"
            data-testid="forced-video-caption"
          >
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
