---
name: Server-side YouTube decipher (youtubei.js v17)
description: How to make youtubei.js stream URLs decipher server-side, and why jintr fails
---

# Server-side YouTube streaming with youtubei.js v17

Used by the in-house YouTube watcher (`/api/youtube/search`, `/api/youtube/stream`)
that lets videos play on locked-down school Chromebooks WITHOUT a service worker
(UV's worker never installs at school; same-origin server streaming does).

## The evaluator problem
youtubei.js v17 ships **no** JavaScript evaluator, so `format.decipher()` throws
"To decipher URLs, you must provide your own JavaScript evaluator". You must
override `Platform.shim.eval` (import `{ Platform }` from `youtubei.js`).

**Eval contract (v17):** `Platform.shim.eval(data, env)` is called with
`data.output` = a script that ALREADY defines `function process(...)` AND ends
with a top-level `return process(<args inlined>)`. So the evaluator must run
`data.output` **as a function body** (wrap in an IIFE) and return its result
`{ sig?, n? }`. Do NOT append your own `process(...)` call and do NOT run it at
top level — that throws "'return' outside of function".

## Why jintr does NOT work
The obvious companion `jintr` (a tiny JS interpreter) fails on the current
YouTube player: it doesn't implement `ClassExpression` (logs
`JavaScript node "ClassExpression" not implemented!` then a downstream TypeError),
and its default scope lacks `Object` etc. Don't go down this path.

## What works: node:vm
Run the wrapped output with Node's built-in `vm`:
`vm.runInContext('(function(){\n'+data.output+'\n})()', vm.createContext({ console }), { timeout: 5000 })`.
Real JS engine → handles classes, `Object.create`, regex, everything. The context
excludes `process`/`require`. This is the standard approach (ytdl-core does the same).

**Why:** vm "isn't a hard sandbox", but the code is YouTube's own player over
HTTPS and the video id is validated `/^[\w-]{11}$/`, so the residual risk is
acceptable for this hobby unblocker.

## Mandatory SSRF guard on the stream
The deciphered format URL is treated as untrusted: before `fetch()`, validate it
is `https:` and hostname matches `*.googlevideo.com` / `*.youtube.com`, else 502.
Skipping this turns `/api/youtube/stream` into an SSRF primitive.

## Stream endpoint behavior
Use `info.chooseFormat({ type: "video+audio", quality: "best" })` (progressive,
≤720p, no server-side muxing). Forward the `Range` header and pass through
upstream 206 + content-type/length/range/accept-ranges so `<video>` can seek.
