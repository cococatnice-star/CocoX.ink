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

## Engine selection: self-host is default, third-party proxies are fallbacks
- The CocoX panel has an engine dropdown. The default `self` engine uses our own
  `/api/proxy` with an address/search bar; the others (`kiwi`=kahoot.cc/kiwi,
  croxy, invisi, uv) embed third-party proxy sites directly.
- **Why self is default and matters most:** a school/network filter (GoGuardian
  etc.) blocks by **domain**. Embedding a third-party proxy in an iframe does NOT
  hide it — the browser still connects to `croxyproxy.com`/`kahoot.cc`/etc., which
  the filter sees and blocks. The ONLY approach that evades domain-level blocking
  is routing through OUR OWN domain (`/api/proxy` on the app's origin), because
  then the filter only ever sees the app's domain. Confirmed in practice: user's
  school blocked every third-party engine; self-host is the real lever.
- **Corollary:** once the school blocks the app's OWN domain, even self-host dies
  and a new domain is needed. There is no client-side or code fix for
  domain-level blocking — be honest about this.
- Constraints for the third-party `kiwi` embed: must NOT be sandboxed (sandbox
  breaks its service worker); cross-origin so we can't drive its navigation; it
  deep-links past a PIN gate and can break silently if kahoot.cc changes.

## Self-hosted Ultraviolet engine (default "CocoX")
- The regex `/api/proxy` can't carry cookies or rewrite deep JS, so heavy SPAs
  (YouTube/Google) break on it. We now self-host **Ultraviolet v3** (a service-worker
  proxy) + a **TompHTTP Bare server**, all on our own origin, as the default engine
  ("CocoX"). The old regex engine is kept as a fallback ("CocoX Lite").
- **Why same-origin matters (again):** UV/Bare run under `/api/*` on the app's own
  domain, so the filter still only ever sees the app domain — the domain-blocking
  rule from above still holds (third-party SW proxies fail because their domain is
  visible; ours is not).
- **Wiring:** UV/baremux/baremod browser dist dirs are copied into the server bundle
  at build time; the server serves them static under `/api/uv`, `/api/baremux`,
  `/api/baremod` and runs the Bare server at `/api/bare/` (HTTP transport only — no
  wisp/epoxy, to avoid WebSockets through the shared proxy). The client registers a
  service worker (scope `/api/uv/service/`) and points the iframe at the encoded URL.
- **Gotchas that cost time:**
  - UV ships `uv.sw.js` that only DEFINES the worker class — you must write a custom
    `sw.js` that importScripts the bundle/config/sw and wires the `fetch` listener.
  - The SW scope (`/api/uv/service/`) does NOT control the SPA at `/`, so you cannot
    use `navigator.serviceWorker.ready`; wait on the registration worker's
    `statechange`→`activated` (and reject on `redundant`/timeout) instead.
  - Bare's `connectionLimiter` defaults to 10 conns/IP — far too low behind Replit's
    shared proxy where clients share upstream IPs; raise it or media sites get 429s.
  - **SSRF:** Bare's `blockLocal: true` is mandatory (same private-IP concern as
    `/api/proxy`). Known residual risk: `/api/proxy` still has a DNS-rebinding/TOCTOU
    window between its `lookup()` and `fetch()` — harden if revisited.
