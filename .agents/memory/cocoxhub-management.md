---
name: CocoXhub script user management
description: How to list/kick Roblox players using the hosted CocoX hub script (cocox.wtf/api/CocoXhub)
---

The hosted Lua at `/api/CocoXhub` gets a guard preamble prepended at serve time that reports the executing Roblox player's UserId+username to `GET /api/CocoXhub/auth` on launch and kicks them if blocked (fails open on network/parse error). Usage is stored in the `script_users` Postgres table.

**Owner management endpoints** (auth: `x-admin-key` HEADER only — query-param fallback was removed):
- `GET /api/CocoXhub/admin/users` → all users, recent first
- `POST /api/CocoXhub/admin/block` body `{ "target": "<userId or username>" }` (username match is case-insensitive)
- `POST /api/CocoXhub/admin/unblock` same body shape

**The admin key** is a *shared env var* `COCOX_ADMIN_KEY` (NOT a Replit secret), so its value is readable via `viewEnvVars({type:"env", keys:["COCOX_ADMIN_KEY"]})` in code_execution. Use it as the `x-admin-key` header — never print it.

**Operating on LIVE users:** real players hit the deployed app, so management curls/fetches must target `https://cocox.wtf/...`, not localhost. The dev and prod databases are separate.

**Why:** the user manages users conversationally ("tell me who's using it / kick this name"). I do it by reading COCOX_ADMIN_KEY and calling the prod admin endpoints.

**How to apply:** after any schema change to `script_users`, the prod DB needs `pnpm --filter @workspace/db run push` against production (see database skill) — publishing does not auto-migrate. Confirm with the user before destructive prod DB ops.
