import { type RefObject } from "react";

// The forced video, locked in the center of the screen (like the classic "you
// are an idiot" prank), with no way out.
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
        className="pointer-events-none w-[min(440px,82vw)] overflow-hidden rounded-md bg-black shadow-2xl"
        data-testid="forced-video-window"
      >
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
