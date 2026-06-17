---
name: YouTube MP4 streamer
description: Why the unblocker's YouTube→MP4 stream endpoint breaks and how to keep it playable
---

The unblocker streams YouTube as progressive MP4 through the api-server (route in `youtube.ts`) using `youtubei.js`, so the browser only ever talks to cocox.wtf.

Rule: do NOT fetch video info with the default (WEB) client for streaming — fetch with mobile clients (IOS/ANDROID) first, falling back to others.

**Why:** YouTube increasingly gates the WEB client behind PO tokens / returns responses with no streaming data, so format selection throws `InnertubeError: Streaming data not available` → 502 → UI shows "Couldn't load this video. YouTube may be blocking it." This is a YouTube-side change, NOT the school firewall. Mobile clients still hand back progressive video+audio without a PO token.

**How to apply:** Try clients in order and use the first that yields a deciphered URL. Keep the SSRF guard (only fetch https googlevideo.com / youtube.com hosts). If it breaks again, first suspect `youtubei.js` lagging behind YouTube's player changes — bump the package before rewriting logic.
