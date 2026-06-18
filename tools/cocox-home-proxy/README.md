# CocoX home proxy

YouTube blocks requests coming from datacenter IPs — which is where the CocoX
server runs. This little program runs on **your home computer** (a normal home
internet connection) and the CocoX server routes its YouTube requests through it,
so they look like they come from your house. That makes the YouTube player work
on the live site.

It only forwards requests to YouTube/Google video hosts and requires a secret
key, so it is **not** an open proxy.

> Trade-off: YouTube on the live site only works while this program (and the
> tunnel) is running on your home computer. If you turn the computer off, YouTube
> stops working until you start it again. Everything else on the site is
> unaffected.

## What you need

- [Node.js](https://nodejs.org) 18 or newer
- [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)
  (a free, no-account tunnel tool from Cloudflare)

## Steps

1. **Start the relay.** In a terminal, from this folder:

   ```bash
   node relay.mjs
   ```

   It prints a **RELAY KEY** (a long random string) and a local address. Leave
   this terminal open.

2. **Start the tunnel.** In a *second* terminal:

   ```bash
   cloudflared tunnel --url http://localhost:8787
   ```

   It prints a public URL ending in `.trycloudflare.com`. Leave this open too.

3. **Send both to the CocoX agent:**
   - the **RELAY KEY** from step 1
   - the **https://...trycloudflare.com** URL from step 2

   The agent stores them as secrets and points the live site at your relay.

## Keeping the URL stable (optional)

The free `trycloudflare.com` URL changes every time you restart the tunnel. If
you want a URL that stays the same, set `COCOX_RELAY_KEY` to a fixed value before
starting (so the key doesn't change either):

```bash
COCOX_RELAY_KEY=your-own-long-secret node relay.mjs
```

and use a [named Cloudflare tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
or an [ngrok static domain](https://ngrok.com) instead of the quick tunnel.
Otherwise, just send the agent the new URL whenever it changes.
