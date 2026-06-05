import { type RefObject } from "react";

// The forced video shown as a single fake browser window, locked in the center
// of the screen (like the classic "you are an idiot" prank), with no way out.
export function BouncingVideoWindow({
  src,
  caption,
  videoRef,
}: {
  src: string;
  caption: string | null;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div
        className="pointer-events-none w-[min(440px,82vw)] overflow-hidden rounded-md border border-[#c8c8c8] bg-white shadow-2xl"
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
    </div>
  );
}
