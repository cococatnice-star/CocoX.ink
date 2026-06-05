import { useEffect, useRef } from "react";

// DVD-screensaver-style caption: the text drifts across the screen and bounces
// off every edge. Used as the message overlay on the owner-forced video.
export function BouncingCaption({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let x = Math.random() * Math.max(1, window.innerWidth - el.offsetWidth);
    let y = Math.random() * Math.max(1, window.innerHeight - el.offsetHeight);
    let vx = 2.4 * (Math.random() < 0.5 ? -1 : 1);
    let vy = 2.0 * (Math.random() < 0.5 ? -1 : 1);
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
    <p
      ref={ref}
      className="pointer-events-none absolute top-0 left-0 whitespace-nowrap text-3xl font-black uppercase tracking-wide text-[#f97316] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] will-change-transform sm:text-5xl"
      data-testid="forced-video-caption"
    >
      {text}
    </p>
  );
}
