import { Router, type IRouter, type Request } from "express";
import { Innertube, UniversalCache, Platform } from "youtubei.js";
import { BG, type BgConfig } from "bgutils-js";
import { JSDOM } from "jsdom";
import vm from "node:vm";

const router: IRouter = Router();

// youtubei.js v17 ships no JavaScript evaluator by default, so deciphering
// stream URLs throws unless we provide one. The script in `data.output` already
// defines a `process(...)` function with the cipher args inlined and ends with a
// top-level `return process(...)`, so it must run as a function body. We wrap it
// in an IIFE and run it with Node's built-in `vm` — a real JS engine, so it
// handles everything YouTube's player code uses (classes, Object.create, etc.).
//
// The vm context only exposes standard JS built-ins plus a console (no `process`,
// `require`, or other Node globals), and we cap execution time so a malformed or
// hostile player script can't hang the request.
Platform.shim.eval = ((data: { output: string }) => {
  const context = vm.createContext({ console });
  return vm.runInContext(`(function () {\n${data.output}\n})()`, context, {
    timeout: 5000,
  }) as { sig?: string; n?: string };
}) as typeof Platform.shim.eval;

// From a datacenter IP (like our deployment), YouTube refuses to return stream
// data unless the request carries a valid "proof of origin" (PO) token bound to
// the session's visitor_data. Without it every client fails with "Streaming data
// not available". We mint one with BotGuard (via bgutils-js) the same way a real
// browser does: run YouTube's BotGuard VM inside a jsdom window, then attest.
async function generatePoToken(
  visitorData: string,
): Promise<string | undefined> {
  // BotGuard expects a browser environment; jsdom provides window/document.
  // `runScripts: "outside-only"` lets us run code inside the jsdom realm via its
  // internal vm context without auto-executing any page scripts.
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
    url: "https://www.youtube.com/",
    runScripts: "outside-only",
  });
  // Run BotGuard against the jsdom window — not Node's globalThis — so the
  // attestation interpreter only ever sees browser globals, never Node's
  // `process`/`require`/etc. This keeps the network-delivered BotGuard code from
  // reaching anything outside a browser-shaped sandbox.
  const bgConfig: BgConfig = {
    fetch: (input, init) => fetch(input, init),
    globalObj: dom.window as unknown as Record<string, unknown> &
      typeof globalThis,
    identifier: visitorData,
    requestKey: "O43z0dpjhgX20SCx4KAo",
  };
  try {
    const challenge = await BG.Challenge.create(bgConfig);
    if (!challenge) return undefined;
    const interpreterJs =
      challenge.interpreterJavascript
        .privateDoNotAccessOrElseSafeScriptWrappedValue;
    if (!interpreterJs) return undefined;
    // Execute the interpreter inside the jsdom realm (browser globals only).
    vm.runInContext(interpreterJs, dom.getInternalVMContext());
    const result = await BG.PoToken.generate({
      program: challenge.program,
      globalName: challenge.globalName,
      bgConfig,
    });
    return result.poToken;
  } finally {
    dom.window.close();
  }
}

// A single shared Innertube client. Creating one fetches YouTube's player code
// (needed to decipher stream URLs) and mints a PO token, so we do it once and
// reuse it. If creation fails (e.g. YouTube briefly blocks the server IP) we
// retry on the next call rather than caching a broken instance.
//
// An Innertube client together with the PO token minted for its session. The
// token is bound to the instance (not a module global) so concurrent rebuilds
// can never pair one session's client with another session's token — WEB/MWEB
// media URLs must echo the matching token back as the `pot` query param.
interface YtSession {
  yt: Innertube;
  poToken: string | undefined;
}
let innertubePromise: Promise<YtSession> | null = null;
function getInnertube(): Promise<YtSession> {
  if (!innertubePromise) {
    innertubePromise = (async () => {
      // A throwaway client just to obtain visitor_data for the PO token.
      const seed = await Innertube.create({ retrieve_player: false });
      const visitorData = seed.session.context.client.visitorData ?? undefined;
      let poToken: string | undefined;
      if (visitorData) {
        try {
          poToken = await generatePoToken(visitorData);
        } catch {
          // Fall back to a token-less client; some videos/clients still work.
          poToken = undefined;
        }
      }
      const yt = await Innertube.create({
        cache: new UniversalCache(false),
        generate_session_locally: true,
        ...(poToken && visitorData
          ? { po_token: poToken, visitor_data: visitorData }
          : {}),
      });
      return { yt, poToken };
    })().catch((err) => {
      innertubePromise = null;
      throw err;
    });
  }
  return innertubePromise;
}

const ID_RE = /^[\w-]{11}$/;

// Route a thumbnail through our own /api/proxy so the browser never requests
// i.ytimg.com directly (which a school filter would block).
function proxiedThumb(url: string | undefined): string | null {
  if (!url) return null;
  const abs = url.startsWith("//") ? `https:${url}` : url;
  return `/api/proxy?url=${encodeURIComponent(abs)}`;
}

interface SearchResult {
  id: string;
  title: string;
  author: string;
  duration: string | null;
  thumb: string | null;
}

// GET /api/youtube/search?q=... -> JSON list of videos.
router.get("/youtube/search", async (req, res): Promise<void> => {
  const q = Array.isArray(req.query.q) ? req.query.q[0] : req.query.q;
  if (typeof q !== "string" || q.trim().length === 0) {
    res.status(400).json({ error: "Missing q parameter" });
    return;
  }

  try {
    const { yt } = await getInnertube();
    const search = await yt.search(q, { type: "video" });
    const out: SearchResult[] = [];
    for (const item of search.results ?? []) {
      // Only keep real videos that expose an id.
      const node = item as unknown as {
        id?: string;
        video_id?: string;
        title?: { text?: string } | string;
        author?: { name?: string };
        duration?: { text?: string };
        thumbnails?: { url?: string }[];
      };
      const id = node.video_id ?? node.id;
      if (typeof id !== "string" || !ID_RE.test(id)) continue;
      const title =
        typeof node.title === "string" ? node.title : node.title?.text ?? "";
      out.push({
        id,
        title,
        author: node.author?.name ?? "",
        duration: node.duration?.text ?? null,
        thumb: proxiedThumb(node.thumbnails?.[0]?.url),
      });
      if (out.length >= 24) break;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ results: out });
  } catch (err) {
    req.log.error({ err }, "YouTube search failed");
    res.status(502).json({ error: "Search failed" });
  }
});

// Defense in depth: deciphered URLs come from YouTube's player code that we run
// through node:vm, so treat them as untrusted. Only ever accept https YouTube
// media hosts — this keeps the stream endpoint from becoming an SSRF primitive.
function asYouTubeMediaUrl(raw: string | undefined): URL | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const okHost =
    /(^|\.)googlevideo\.com$/i.test(u.hostname) ||
    /(^|\.)youtube\.com$/i.test(u.hostname);
  return okHost ? u : null;
}

// Fetch a YouTube media URL while keeping the SSRF allowlist intact across
// redirects. Node's default `redirect: "follow"` would only validate the first
// hop, so a crafted 30x Location could escape to an arbitrary host. We follow
// manually and re-validate every hop against asYouTubeMediaUrl.
async function fetchYouTubeMedia(
  target: URL,
  init: RequestInit,
): Promise<Response> {
  const MAX_REDIRECTS = 5;
  let current = target;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(current, { ...init, redirect: "manual" });
    if (res.status < 300 || res.status >= 400) return res;
    const location = res.headers.get("location");
    await res.body?.cancel();
    if (!location) return res;
    const next = asYouTubeMediaUrl(new URL(location, current).toString());
    if (!next) throw new Error("redirect to disallowed host");
    current = next;
  }
  throw new Error("too many redirects");
}

// Resolve a *playable* progressive (video+audio) URL for a video id. YouTube
// gates clients differently (PO tokens, bot checks on datacenter IPs), so we try
// several in order. Mobile clients return directly-fetchable URLs and work from
// most IPs, so try them first; WEB/MWEB (which rely on the PO token) are the
// fallback for IPs where the mobile clients come up empty. A deciphered URL is
// not proof of playability — some clients hand back URLs that 403 on fetch — so
// each candidate is probed before we commit to it.
async function resolveStreamUrl(
  yt: Innertube,
  poToken: string | undefined,
  v: string,
  log: Request["log"],
): Promise<URL | undefined> {
  const STREAM_CLIENTS = ["IOS", "ANDROID", "WEB", "MWEB", "TV_EMBEDDED"] as const;
  for (const client of STREAM_CLIENTS) {
    try {
      const info = await yt.getInfo(v, { client });
      // Combined video+audio caps at 720p but avoids server-side muxing.
      const format = info.chooseFormat({ type: "video+audio", quality: "best" });
      const deciphered = await format.decipher(yt.session.player);
      // WEB/MWEB media URLs are rejected by googlevideo (403) unless this
      // session's PO token is echoed back as the `pot` query param. youtubei.js
      // v17 does not append it, so we do. Mobile clients don't use a PO token.
      let withPot = deciphered;
      if (poToken && (client === "WEB" || client === "MWEB")) {
        try {
          const u = new URL(deciphered);
          u.searchParams.set("pot", poToken);
          withPot = u.toString();
        } catch {
          // Leave the URL untouched; asYouTubeMediaUrl will reject if malformed.
        }
      }
      const target = asYouTubeMediaUrl(withPot);
      if (!target) continue;
      // Probe with a tiny range request; only commit if the bytes actually flow.
      const probe = await fetchYouTubeMedia(target, {
        headers: { Range: "bytes=0-1" },
      });
      await probe.body?.cancel();
      if (probe.ok || probe.status === 206) return target;
      log.warn({ client, v, status: probe.status }, "YouTube stream URL not playable");
    } catch (err) {
      log.warn({ err, client, v }, "YouTube stream client attempt failed");
    }
  }
  return undefined;
}

// GET /api/youtube/stream?v=VIDEO_ID -> the video bytes, streamed from the
// server so the browser only ever talks to cocox.wtf. Honors HTTP Range so the
// <video> element can seek and start playing before the whole file arrives.
router.get("/youtube/stream", async (req, res): Promise<void> => {
  const v = Array.isArray(req.query.v) ? req.query.v[0] : req.query.v;
  if (typeof v !== "string" || !ID_RE.test(v)) {
    res.status(400).send("Invalid video id");
    return;
  }

  try {
    let session = await getInnertube();
    // resolveStreamUrl already validated the host (asYouTubeMediaUrl) and
    // confirmed the bytes flow, so the returned URL is safe and playable.
    let target = await resolveStreamUrl(
      session.yt,
      session.poToken,
      v,
      req.log,
    );
    if (!target) {
      // A long-running server can hold a stale player/session (YouTube rotates
      // its player JS), which breaks deciphering until the client is rebuilt.
      // Drop the cached instance and try once more with a fresh one.
      innertubePromise = null;
      session = await getInnertube();
      target = await resolveStreamUrl(
        session.yt,
        session.poToken,
        v,
        req.log,
      );
    }
    if (!target) {
      req.log.error({ v }, "No playable YouTube format found");
      res.status(502).send("Stream failed");
      return;
    }

    const range = req.get("range");
    const upstream = await fetchYouTubeMedia(target, {
      headers: range ? { Range: range } : {},
    });

    if (!upstream.ok && upstream.status !== 206) {
      res.status(502).send("Upstream stream error");
      return;
    }

    res.status(upstream.status);
    for (const h of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
    ]) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }
    if (!upstream.headers.get("accept-ranges")) {
      res.setHeader("Accept-Ranges", "bytes");
    }
    res.setHeader("Cache-Control", "no-store");

    if (!upstream.body) {
      res.end();
      return;
    }

    const reader = upstream.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && !res.write(Buffer.from(value))) {
          await new Promise<void>((r) => res.once("drain", r));
        }
      }
      res.end();
    } catch {
      res.destroy();
    }
  } catch (err) {
    req.log.error({ err, v }, "YouTube stream failed");
    if (!res.headersSent) res.status(502).send("Stream failed");
    else res.destroy();
  }
});

export default router;
