---
name: Video artifact scaffold pre-existing typecheck errors
description: The video-js artifact scaffold ships failing `tsc` — don't mistake it for a regression you introduced.
---

# Video (video-js) artifact scaffold fails typecheck out of the box

`pnpm --filter @workspace/<video-artifact> run typecheck` reports errors **on a fresh, untouched scaffold** — confirmed by comparing two independently-created video artifacts (`intro-video` vs `cocox-intro`): the error sets were byte-for-byte identical, in scaffold-owned files only.

Pre-existing errors live in: `src/hooks/use-mobile.tsx`, `src/lib/video/animations.ts`, `src/lib/video/hooks.ts` (the protected recording file — do NOT edit it), and `src/main.tsx`. They are two kinds:
- `TS2304 Cannot find name 'window'` / `TS2584 'document'` — the tsconfig `lib` is missing/under-configured for DOM in the typecheck path.
- `TS2322 ... not assignable to type 'Variant'` in `animations.ts` — framer-motion preset typings mismatch the installed version.

**How to apply:** When you build/edit a video and typecheck fails, diff the error list against an untouched video artifact (or this list). If every error is in the scaffold files above and none are in your `video_scenes/*` or `VideoTemplate.tsx`, your change is clean — the video runs fine (Vite doesn't typecheck). Don't "fix" it by editing `hooks.ts` or rewriting scaffold presets; that's scope creep and risks the export pipeline. Verify your own scene files compile instead.

**Why:** wasted a verification pass chasing these as if the design subagent had introduced them; they predate any edit.
