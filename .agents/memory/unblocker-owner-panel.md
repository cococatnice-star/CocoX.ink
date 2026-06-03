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
