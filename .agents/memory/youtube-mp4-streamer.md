---
name: YouTube MP4 streamer
description: Why the unblocker's YouTube→MP4 stream endpoint breaks and how to keep it playable
---

The unblocker streams YouTube as progressive MP4 through the api-server (route in `youtube.ts`) using `youtubei.js`, so the browser only ever talks to cocox.wtf.

Rule: do NOT fetch video info with the default (WEB) client for streaming — fetch with mobile clients (IOS/ANDROID) first, falling back to others.

**Why:** YouTube increasingly gates the WEB client behind PO tokens / returns responses with no streaming data, so format selection throws `InnertubeError: Streaming data not available` → 502 → UI shows "Couldn't load this video. YouTube may be blocking it." This is a YouTube-side change, NOT the school firewall. Mobile clients still hand back progressive video+audio without a PO token.

**How to apply:** Try clients in order and use the first that yields a deciphered URL. Keep the SSRF guard (only fetch https googlevideo.com / youtube.com hosts). If it breaks again, first suspect `youtubei.js` lagging behind YouTube's player changes — bump the package before rewriting logic.

**A deciphered URL is NOT proof of playability.** Some clients (notably WEB) return a URL that then 403s on fetch. Always probe each candidate with a tiny `Range: bytes=0-1` request and only commit a URL whose probe is ok/206. This is what keeps dev working and prevents serving dead URLs.

**Dev cannot reproduce the production failure.** Prod runs on a datacenter IP (autoscale); dev does not. On datacenter IPs YouTube refuses stream data without a Proof-of-Origin (PO) token, so the prod-only fix (PO token via `bgutils-js`) is unverifiable from dev and must be treated as best-effort. Verify prod via `fetch_deployment_logs`, not dev curls.

**PO-token / WEB caveats:** the WEB-client `pot=` query-param echo did NOT make WEB fetchable even in dev (still 403) — keep mobile-first ordering, treat WEB+pot as a gated fallback only. If you keep `bgutils-js`, run the BotGuard interpreter inside the jsdom realm's own VM context (browser globals only), never via bare `new Function` in Node's global scope. Bind the minted PO token to its Innertube instance (return them together) — a module-global token can desync from a concurrently-rebuilt session.

**SSRF across redirects:** the googlevideo host allowlist must be re-checked on every redirect hop. Use `redirect: "manual"` and re-validate each `Location` — default `follow` only validates the first hop.

**Third-party RapidAPI download APIs do NOT solve the datacenter-IP block — do not re-attempt this path.** Verified against YTStream, DataFanatic's youtube-media-downloader, and (per research) loader.to/SaveTube: every *reliable* RapidAPI YouTube downloader returns raw `googlevideo.com` links that carry an `ip=<provider's server IP>` lock param (e.g. `ip=176.1.206.249`). Those bytes 403 from any IP except the provider's, so our server can never proxy them — fails in dev AND prod. The only "proxified"/own-host APIs that would work are dead (0% service level, ~131s latency). **Why:** googlevideo signed URLs bind to the resolving IP. **How to apply:** the only robust fix is to route our OWN youtubei.js requests (player API + media fetch) through a **residential/ISP proxy** so the lock IP == the fetch IP. Datacenter proxies (incl. free Webshare) are blocked just like our server. RapidAPI key is account-wide (one key works across all subscribed APIs), so testing another API needs only a free subscription, not a new key — but it won't change the IP-lock outcome.
