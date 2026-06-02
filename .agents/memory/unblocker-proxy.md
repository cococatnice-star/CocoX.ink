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

## Accepted limitation
- Heavy SPA/login sites (TikTok, YouTube, Instagram) still break — regex HTML
  rewriting can't cover dynamic XHR/fetch/WebSocket. User accepted this.
