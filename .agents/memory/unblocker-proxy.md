---
name: Unblocker site proxy
description: How the embedded-browser proxy is wired and why SSRF defenses are mandatory
---

# Unblocker embedded-browser proxy

The "unblocker" artifact (path `/`) loads blocked sites inside an iframe via a
server-side proxy in the api-server (`/api/proxy?url=<target>`).

## Why it works
- Proxied content is served from our own origin through the shared proxy at `/api`,
  so the iframe is same-origin and its JS-rewritten navigations stay within the proxy.
- The proxy does NOT copy upstream `X-Frame-Options` / `Content-Security-Policy`
  headers (it builds a fresh response), which is what lets framing-blocked sites load.

## SSRF defense (do not remove)
- **Why:** an open `url=` proxy can be pointed at internal hosts (loopback, RFC1918,
  CGNAT, link-local `169.254.169.254` cloud metadata). Must be blocked.
- **How to apply:** resolve hostname via DNS and reject private/reserved IPs BEFORE
  fetching; follow redirects manually (`redirect: "manual"`) and re-validate every
  hop — `fetch`'s `redirect: "follow"` bypasses the per-hop IP check. Also enforce a
  request timeout and a max body size (non-HTML is buffered into memory).

## All-methods + raw body forwarding
- **Why:** proxied SPAs POST to `/api/proxy` (form submits, XHR). A GET-only route
  404s those, breaking logins/search. The proxy must forward the original method
  and request body to upstream.
- **How to apply:** route is `router.all("/proxy")`. The api-server's body parsers
  (`express.json`/`urlencoded`) MUST be skipped for the `/api/proxy` path (skipProxy
  helper in app.ts) so the raw stream reaches the handler; otherwise the body is
  consumed before forwarding. Read it with a size-capped `readRawBody` that also
  rejects on client abort/close and times out (no hanging requests). On redirect
  downgrade (303, or 301/302 on POST → GET) drop the body AND `Content-Type` header.
- Non-HTML passthrough streams with incremental byte-counting (reject before fully
  buffering oversized chunked responses), not `arrayBuffer()`.

## Search engine
- Address-bar non-URL queries resolve to DuckDuckGo (`duckduckgo.com/?q=`), not
  Google — user preference.

## CocoX delegates browsing to kahoot.cc's "kiwi" proxy
- **Why:** our own `/api/proxy` (regex HTML rewriting) can't handle SPA/login
  sites; kahoot.cc runs a real service-worker proxy that does. So the CocoX panel
  embeds `https://kahoot.cc/kiwi.html` directly in an iframe instead.
- **Constraints to respect:** (1) the embed is cross-origin, so our own UI cannot
  drive its navigation — kiwi has its own search bar; don't try to reattach an
  address bar/quick-links to it. (2) The iframe must NOT be sandboxed — a sandbox
  blocks the proxy's service worker. (3) It depends on a third-party domain and an
  undocumented deep-link past their PIN gate, so keep a load-timeout + retry
  fallback; expect silent breakage if kahoot.cc changes routing/gate/CSP.
- `/api/proxy` (all-methods, SSRF-hardened) is kept but no longer used by the UI.

## Accepted limitation
- Heavy SPA/login sites on our OWN regex proxy still break — that's why CocoX
  delegates to kahoot.cc's kiwi proxy instead.
