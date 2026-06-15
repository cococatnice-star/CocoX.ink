---
name: Unblocker owner control panel
description: Design constraints for the owner-controlled site-wide broadcast + "updating" lockout feature in the unblocker artifact.
---

# Owner control panel (cocox.wtf unblocker)

Entering the correct access code ("CocoXontop") makes a visitor an "owner": owner control bar in the CocoX panel (broadcast input, Clear, Update toggle), a site-wide announcement banner shown to everyone, and an "We are Updating Right Now / Come Back Later" lockout shown to all non-owners.

## Cross-instance realtime MUST be DB + polling
The app deploys on **autoscale → multiple instances, no shared memory**. Any site-wide state shared between visitors (announcement, update flag) lives in Postgres (`site_state`, a single fixed-id row) and clients **poll** `GET /api/site-state` (~4s). Writes go through `POST /api/site-state` gated by the owner password.
**Why:** in-memory state / WebSocket / SSE do not propagate across autoscale instances, so a broadcast set on one instance would be invisible to visitors served by another. Do not "optimize" this into in-process state.

## Owner password is intentionally public
The access code is hardcoded client-side and also the server-side write gate (`OWNER_PASSWORD` env, falls back to the same constant). This is an **accepted tradeoff** for this gag app — do not treat the public client password as a bug. If `OWNER_PASSWORD` env is ever set to something different from the client constant, owner UI unlocks locally but writes silently 401; keep them in sync.

## Lockout escape hatch (non-obvious)
When update mode is on, non-owners are blocked. Owners get back in two ways: owner flag is persisted in `localStorage`, and the global Shift+@ shortcut (plus the legacy confirm/lag entry chain) routes to the **password modal** instead of opening the panel when `updateMode && !isOwner`.
**Why:** an earlier version let the Shift+@ entry chain call `setIsOpen(true)` with no owner/password check, so non-owners bypassed the lockout. Any new path that opens the panel must respect `updateMode && !isOwner`.

## "Play audio for everyone" broadcast (token pattern)
Owner button sets `site_state.audioToken` to a fresh value (`String(Date.now())`); every client plays an mp3 when the polled token **changes**. Client tracks `lastAudioTokenRef` (init `undefined`): first poll only establishes a baseline (never replay on load), subsequent polls play only when token is non-null and differs. Reset = set token to null.
**Why:** the same DB+poll bus as the banner; a counter/timestamp token is the cross-instance way to fire a one-shot event without WS/SSE.
**Autoplay gotcha:** browsers block programmatic `audio.play()` until a user gesture. We "unlock" on the first pointerdown/keydown (muted play→pause). Listeners are removed **only on a successful unlock** — if the muted play rejects (media not ready), keep listening so the next gesture retries, else playback stays blocked forever for that visitor. Visitors who never interact will not hear it (unavoidable).
**Not-logged-in / uninteracted visitors:** "everyone" broadcasts already reach anonymous visitors (poll + overlay never require login; only presence reporting and single-user targeting need a name). The real gap was a one-shot audio trigger arriving *while autoplay is blocked* being lost forever. Fix: `pendingAudioRef` — `playEveryoneAudio()` sets it true on a rejected `play()`, and the first-gesture unlock replays it. **Why:** logging in is itself the gesture that grants sticky activation, so logged-in users hear it but uninteracted/anonymous ones didn't.

## "Play video on users" forced broadcast (persistent active-state, NOT a token)
Owner casts a video to "everyone" or one signed-in user; targeted non-owners get a full-screen, un-closable overlay (z-[80], no close button, loops, `BouncingVideoWindow.tsx`) that **reappears after reload** until the owner hits Stop Video. NOTE: despite the filename, the video no longer bounces (DVD-screensaver) — per user request it's a plain, chrome-free video locked centered on screen. The forced-video effect mirrors the audio fix: muted-autoplay fallback + always-on capture-phase gesture listeners (pointerdown/mousedown/keydown/touchstart/click) that unmute on first interaction after reload. Unlike the audio broadcast (one-shot token), this is persistent state in `site_state` (`videoActive`/`videoSrc`/`videoTarget`/`videoCaption`) — re-show on reload is automatic because the row stays active. `videoCaption` is a big text overlay (default "You are an idiot", owner-editable). Owner is exempt (`!isOwner`).
**Why state not token:** "can't exit even after restart" requires durable active state, not a fire-once event.
**Targeting needs identity:** `site_users` table + `POST /api/presence` (upsert name on login + every 60s) + `GET /api/users` (recent window) populate the owner's target picker. Current user name persisted in `localStorage.cocox_user`. Same accepted public-password tradeoff — presence names are spoofable, `isOwner` is client-side; do NOT "fix" with real auth unless asked (gag app).
**History:** this whole feature was deleted once and then restored at the user's request — if asked to remove again, the prior removal reverse-applied cleanly via the removal commit.

## Non-owner lockout modes (Shutdown, Bypassing Blocker, Update) — all share one rule
Each is a persistent `site_state` boolean (`updateMode` / `shutdownMode` / `bypassMode`), DB+poll, re-shows on reload (NOT a token), owner exempt (`mode && !isOwner`), with its own full-screen overlay + (for shutdown/bypass) a separate looping `<audio>` element.
- **Shutdown** (`btn-shutdown-toggle`, z-[50]): "ShutDown / Hope you Had Fun!" + looping track.
- **Bypassing Blocker** (`btn-bypass-toggle`, z-[55], overlay testid `bypass-blocker-overlay` — NOT `bypass-overlay`, which is the old Shift+? prank video): "Error Detected / Blocker Bypassing" + a fake "code being rewritten" terminal (interval appends random lines from a pool, autoscrolls) + looping FNAF music-box track.
**CRITICAL — any new lockout mode must be added to BOTH panel-open guards:** the Melvin/Shift+@ modal check AND `enterAsUser()` (login completion). The latter runs inside a `setTimeout`, so it reads `*ModeRef` mirror refs, not state. A code review caught `enterAsUser` only checking `updateMode` — a non-owner could finish login and land in the panel *behind* the lockout. Both guards now use `(updateMode || shutdownMode || bypassMode) && !isOwner`.

## Per-element audio unlock (general rule, learned the hard way)
Each `<audio>` element must be **individually** unlocked by a muted play→pause during a real user gesture; unlocking one element does NOT unlock another. So with multiple audio elements (everyone-broadcast + shutdown-loop), the first-gesture handler must prime **all** of them and only detach the gesture listeners once **every** element is unlocked (`Promise.all([...]).then` → detach only if all ok).
**Why:** the shutdown track plays at an arbitrary *later* time (owner toggles it long after the visitor's first interaction). If its element was never primed, that programmatic `play()` is autoplay-blocked, and since the listeners already detached after unlocking the everyone-element, nothing ever retries it. Priming every element up front fixes it. Each element also keeps its own `pending*Ref` for one-shots that arrive while still blocked.

## Login / account screen (per-device)
The Shift+@ entry (and "Request Access" link) opens a login modal, not a raw access-code prompt. Accounts are name+PIN stored **client-side in localStorage** (`cocox_accounts`, JSON array) — per-device, no backend. Login = enter PIN → matched account greets "Welcome back, <name>". Create = name + chosen PIN (PIN must be unique + not the owner PIN). Owner PIN `CocoXontop` still logs in as owner.
**Why per-device:** accounts are personalization only; the real secret gate is the Shift+@ keystroke, so account login can't weaken the disguise. The update-mode lockout overlay is gated on `isOwner` at `z-[45]` above the panel, so a non-owner account login opens the panel *behind* the lockout — no bypass.
