---
name: YouTube home-relay key sync
description: How to reliably pin and verify the home-relay auth key shared between the relay PC and the YT_RELAY_KEY secret
---

The home relay (`tools/cocox-home-proxy/relay.mjs`) auth key must match the server's
`YT_RELAY_KEY` secret exactly, or YouTube calls fail with `Failed to get player id: 403`
(youtubei.js surfaces the relay's 403 auth rejection as a player error).

**Pin the relay key — don't chase the random one.** If `COCOX_RELAY_KEY` is unset the
relay generates a NEW random 48-hex key on EVERY start, so any key you copy is stale the
moment the relay restarts. On Windows, `start-relay.bat` and "set the env var, then run
node in another step/window" both silently fail to apply the var (Notepad `.txt`
extension, `set VAR = val` spaces, or separate shell sessions). The one approach that
works: a SINGLE PowerShell line that sets and launches in the same process:
`$env:COCOX_RELAY_KEY="<key>"; node relay.mjs`. Pick a distinctive key (e.g.
`cocox-relay-...`) so a stale-clipboard mis-paste is obvious.

**Verify each side independently — never trust the agent's bash env for secrets.**
- Relay side: probe the tunnel yourself — `curl -X POST <tunnel> -H "x-relay-key: <key>"
  -H "x-relay-url: https://www.google.com/generate_204" -H "x-relay-method: GET"
  -H "x-relay-headers: e30="`. 204 = key accepted; 403 "forbidden" = key wrong. Probe
  `x-relay-url: https://www.youtube.com/` to confirm the home IP isn't itself blocked.
- Secret side: the agent's `bash`/`node -e` `process.env.YT_RELAY_KEY` is STALE after a
  secret change (shows the old value). The only reliable read is the freshly-restarted
  dev server — temporarily log `crypto.sha256(RELAY_KEY).slice(0,12)` in the stream route,
  restart, hit it, compare the fingerprint. Remove the debug after.

**Why:** users repeatedly mis-paste the long hex key (clipboard holds an older key) and
the relay keeps regenerating, so "the key" drifts on both sides at once. Pinning + dual
fingerprint verification is the only way to converge.

**Dev vs prod:** keep `YT_RELAY_URL` ONLY in production env — dev (and the Replit dev
container) streams YouTube fine directly, and shouldn't depend on the home tunnel being
up. The `YT_RELAY_KEY` secret is shared across envs. Free trycloudflare tunnel URLs
change on restart, so any URL change requires updating prod `YT_RELAY_URL` AND
republishing (prod loads env/secrets at deploy start).
