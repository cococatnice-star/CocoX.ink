---
name: Porting a video-js intro into a live site
description: How to reuse a video-js artifact's animation as an in-app splash/loading screen
---

# Reusing a video-js intro as a website splash screen

A video-js artifact (e.g. `artifacts/intro-video`) is built for *recording/looping*, so it
drives scenes with `useVideoPlayer`. To embed the same animation as a real loading screen in
another app you must **re-implement the controller**, not import the video component.

**Rule:** In the destination app, build a self-contained overlay component that:
- advances scenes with plain `setTimeout` (NOT `useVideoPlayer`), plays **once**, then dismisses.
- dismisses via `AnimatePresence` with `onExitComplete={onComplete}` so the fade finishes before reveal.
- gates display once per session with `sessionStorage` (wrap reads/writes in try/catch for private mode; guard `typeof window`).
- supports skip: click + keyboard (Escape/Enter/Space) + respect `prefers-reduced-motion` (short-circuit to done).

**Don't forget the non-component dependencies** the video artifact's own files provided:
- custom CSS classes (e.g. `.grid-bg`) live in the video artifact's `index.css` — copy them into the destination `index.css`.
- web fonts (e.g. Space Grotesk, JetBrains Mono) are loaded via the video artifact's `index.html` — add the same `<link>` to the destination `index.html`, or set `fontFamily` inline.

**Why:** Without copying the CSS/fonts the animation renders but looks wrong (missing grid, fallback fonts), and reusing `useVideoPlayer` makes it loop/never hand control back to the app.
