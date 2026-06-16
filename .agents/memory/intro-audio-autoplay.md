---
name: In-app intro soundtrack & browser autoplay
description: How to add a soundtrack to an on-load splash/intro overlay given browser autoplay restrictions
---

# Soundtrack on an auto-shown intro/splash overlay

Browsers block audible autoplay on first page load (no prior user gesture / low media
engagement). An intro overlay that mounts on load therefore cannot rely on `audio.play()`
succeeding. Build it like this:

- **Try autoplay on mount, then unlock on first gesture.** Attempt `play()`; on rejection,
  keep `pointerdown`/`keydown`/`touchstart` capture-phase listeners that retry `play()`.
- **Race-safety:** a real user gesture must always trigger a fresh `play()`, even if the
  initial auto-attempt's promise is still pending — never let a pending attempt swallow the
  gesture. Guard the `.then` against double-resolve; remove the gesture listeners only after
  a successful start (one-shot).
- **Unlock-vs-skip conflict:** if the overlay is also click/key "skip-to-dismiss", the first
  gesture that enables sound would also dismiss the intro (so the user never hears it). Set a
  `suppressSkip` flag in the unlock handler and consume it once in the shared skip handler.
  Crucially, only set suppression for interactions that will ALSO call skip — pointer/touch
  (overlay click) and the actual skip keys — otherwise an unrelated keypress latches the flag
  and swallows the next real skip. Clear suppression if a gesture-initiated `play()` rejects.
- **Fades:** ramp volume in on start and out on dismiss via a single shared rAF cancel ref so
  fade-out always cancels an in-flight fade-in; pause on unmount.
- **Reduced motion:** skip the intro entirely AND don't start audio when `prefers-reduced-motion`.

**Why:** autoplay policy + the skip affordance interact in non-obvious ways; getting the
suppression scope wrong (setting it on any key) silently breaks the next skip.

Assets: import audio through the Vite `@assets` alias (this repo already serves `@assets/*.mp3`/`*.mp4`).

## Gotcha: clamp HTMLMediaElement.volume in fade ramps
A rAF volume ramp (`from + (to - from) * p`) can write a value a hair outside `[0,1]`
from float drift or overlapping fade-in→fade-out ramps. Assigning that throws
`Failed to set 'volume' ... outside the range [0,1]`. Always clamp:
`audio.volume = Math.max(0, Math.min(1, value))`. **Why:** surfaced as a visible
runtime-error overlay only after rapid scene/dismiss fades; bound-checking is required, not optional.
