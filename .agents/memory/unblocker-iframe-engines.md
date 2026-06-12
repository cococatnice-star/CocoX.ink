---
name: Unblocker iframe engines
description: Rule for how the unblocker browser iframe must load content so school filters can't block it
---

# Unblocker iframe content must be same-origin

Everything rendered in the unblocker's browser `<iframe>` (home.tsx) must resolve to a
**same-origin URL on cocox.wtf** — either the UV proxy (`/api/uv/service/...` via
`ensureUvReady()` + `encodeUvUrl()`) or the lite regex proxy (`/api/proxy?url=...`).

**Never set the iframe src to a third-party domain directly** (e.g.
`https://www.youtube-nocookie.com/embed/...`). A school network filter (GoGuardian /
"DPS acceptable use policy" block page) blocks by destination domain. If the iframe
points at youtube directly, the browser makes a request the filter can see and blocks
it — even though other sites loaded through the proxy work fine. That asymmetry
("normal sites open, only YouTube blocked") is the tell that a destination escaped the
proxy.

**Why:** the filter only ever sees encrypted traffic to cocox.wtf when content is
proxied; the actual upstream fetch is made server-side by our Bare server, off the
school network. Direct third-party iframe srcs defeat this.

**How to apply:** when adding any new "engine" or embed (YouTube watcher, etc.), route
its URL through UV before assigning to the iframe. A direct-embed fallback is only
acceptable when UV init fails (it will be blockable, but it's a last resort, not the
primary path). The UV engine itself is kept as an internal `UV_ENGINE` constant (not in
the selectable list) so Blooket and any proxied embeds can use it.
