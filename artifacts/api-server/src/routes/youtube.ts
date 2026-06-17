import { Router, type IRouter, type Request } from "express";
import { Innertube, UniversalCache, Platform } from "youtubei.js";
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

// A single shared Innertube client. Creating one fetches YouTube's player code
// (needed to decipher stream URLs), so we do it once and reuse it. If creation
// fails (e.g. YouTube briefly blocks the server IP) we retry on the next call
// rather than caching a broken instance.
let innertubePromise: Promise<Innertube> | null = null;
function getInnertube(): Promise<Innertube> {
  if (!innertubePromise) {
    innertubePromise = Innertube.create({
      cache: new UniversalCache(false),
      generate_session_locally: true,
    }).catch((err) => {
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
    const yt = await getInnertube();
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

// Resolve a playable progressive (video+audio) URL for a video id. YouTube
// gates clients differently (PO tokens, bot checks on datacenter IPs), so we try
// several in order and use the first that yields a deciphered URL. Mobile and
// TV-embedded clients are the most reliable from a server; WEB usually returns
// no streaming data at all now.
async function resolveStreamUrl(
  yt: Innertube,
  v: string,
  log: Request["log"],
): Promise<string | undefined> {
  const STREAM_CLIENTS = ["IOS", "ANDROID", "TV_EMBEDDED", "MWEB", "WEB"] as const;
  for (const client of STREAM_CLIENTS) {
    try {
      const info = await yt.getInfo(v, { client });
      // Combined video+audio caps at 720p but avoids server-side muxing.
      const format = info.chooseFormat({ type: "video+audio", quality: "best" });
      const url = await format.decipher(yt.session.player);
      if (url) return url;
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
    let yt = await getInnertube();
    let url = await resolveStreamUrl(yt, v, req.log);
    if (!url) {
      // A long-running server can hold a stale player/session (YouTube rotates
      // its player JS), which breaks deciphering until the client is rebuilt.
      // Drop the cached instance and try once more with a fresh one.
      innertubePromise = null;
      yt = await getInnertube();
      url = await resolveStreamUrl(yt, v, req.log);
    }
    if (!url) {
      req.log.error({ v }, "No playable YouTube format found");
      res.status(502).send("Stream failed");
      return;
    }

    // Defense in depth: the deciphered URL comes from YouTube's player code that
    // we run through node:vm, so treat it as untrusted. Only ever fetch https
    // YouTube media hosts — this prevents the stream endpoint from being turned
    // into an SSRF primitive if that output were ever manipulated.
    let target: URL;
    try {
      target = new URL(url);
    } catch {
      res.status(502).send("Stream failed");
      return;
    }
    const isYouTubeMedia =
      target.protocol === "https:" &&
      (/(^|\.)googlevideo\.com$/i.test(target.hostname) ||
        /(^|\.)youtube\.com$/i.test(target.hostname));
    if (!isYouTubeMedia) {
      req.log.warn({ host: target.hostname }, "Blocked non-YouTube stream host");
      res.status(502).send("Stream failed");
      return;
    }

    const range = req.get("range");
    const upstream = await fetch(target, {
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
