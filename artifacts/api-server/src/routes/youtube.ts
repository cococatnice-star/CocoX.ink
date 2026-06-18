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

// Defense in depth: stream URLs come from YouTube's player code (run through
// node:vm) or a third-party resolver, so treat them as untrusted. Only ever
// accept https YouTube media hosts — this keeps the stream endpoint from
// becoming an SSRF primitive.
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

// A deciphered/resolved URL is not proof of playability — some come back and
// then 403 on fetch. Probe with a tiny range request and only commit a URL
// whose bytes actually flow.
async function probePlayable(target: URL): Promise<boolean> {
  const probe = await fetchYouTubeMedia(target, {
    headers: { Range: "bytes=0-1" },
  });
  await probe.body?.cancel();
  return probe.ok || probe.status === 206;
}

// --- Resolver 1: direct via youtubei.js -----------------------------------
// Works from residential IPs (e.g. the dev environment). On datacenter IPs
// (our deployment) YouTube refuses stream data to every client, so this comes
// up empty there and we fall back to the third-party resolver below.
async function resolveStreamUrl(
  yt: Innertube,
  v: string,
  log: Request["log"],
): Promise<URL | undefined> {
  // Mobile clients return directly-fetchable progressive URLs from most IPs.
  const STREAM_CLIENTS = ["IOS", "ANDROID", "WEB", "MWEB", "TV_EMBEDDED"] as const;
  for (const client of STREAM_CLIENTS) {
    try {
      const info = await yt.getInfo(v, { client });
      // Combined video+audio caps at 720p but avoids server-side muxing.
      const format = info.chooseFormat({ type: "video+audio", quality: "best" });
      const target = asYouTubeMediaUrl(await format.decipher(yt.session.player));
      if (!target) continue;
      if (await probePlayable(target)) return target;
      log.warn({ client, v }, "YouTube stream URL not playable");
    } catch (err) {
      log.warn({ err, client, v }, "YouTube stream client attempt failed");
    }
  }
  return undefined;
}

async function resolveDirect(
  v: string,
  log: Request["log"],
): Promise<URL | undefined> {
  let yt = await getInnertube();
  let target = await resolveStreamUrl(yt, v, log);
  if (!target) {
    // A long-running server can hold a stale player/session (YouTube rotates
    // its player JS), which breaks deciphering until the client is rebuilt.
    innertubePromise = null;
    yt = await getInnertube();
    target = await resolveStreamUrl(yt, v, log);
  }
  return target;
}

// --- Resolver 2: third-party download API ---------------------------------
// YouTube blocks server-to-server requests from datacenter IPs, so the direct
// resolver fails on our deployment. This API runs from clean IPs and hands back
// signed googlevideo URLs we can then stream. Requires RAPIDAPI_KEY; when it is
// absent this resolver is a no-op and we rely solely on the direct path.
const RAPIDAPI_HOST = "ytstream-download-youtube-videos.p.rapidapi.com";

interface YtStreamFormat {
  url?: string;
  mimeType?: string;
  qualityLabel?: string;
  height?: number;
}

function qualityRank(f: YtStreamFormat): number {
  if (typeof f.height === "number") return f.height;
  const m =
    typeof f.qualityLabel === "string" ? f.qualityLabel.match(/(\d+)/) : null;
  return m ? Number(m[1]) : 0;
}

async function resolveViaRapidApi(
  v: string,
  log: Request["log"],
): Promise<URL | undefined> {
  const key = process.env.RAPIDAPI_KEY;
  if (!key) return undefined;

  let data: { formats?: YtStreamFormat[] };
  try {
    const res = await fetch(
      `https://${RAPIDAPI_HOST}/dl?id=${encodeURIComponent(v)}`,
      { headers: { "x-rapidapi-key": key, "x-rapidapi-host": RAPIDAPI_HOST } },
    );
    if (!res.ok) {
      log.warn({ v, status: res.status }, "RapidAPI YouTube resolve failed");
      return undefined;
    }
    data = (await res.json()) as { formats?: YtStreamFormat[] };
  } catch (err) {
    log.warn({ err, v }, "RapidAPI YouTube request error");
    return undefined;
  }

  // Progressive (video+audio) mp4 formats only, highest quality first.
  const candidates = (data.formats ?? [])
    .filter(
      (f) =>
        typeof f.url === "string" &&
        typeof f.mimeType === "string" &&
        /video\/mp4/i.test(f.mimeType),
    )
    .sort((a, b) => qualityRank(b) - qualityRank(a));

  for (const f of candidates) {
    const target = asYouTubeMediaUrl(f.url);
    if (!target) continue;
    try {
      if (await probePlayable(target)) return target;
      log.warn({ v }, "RapidAPI stream URL not playable");
    } catch (err) {
      log.warn({ err, v }, "RapidAPI stream probe error");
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
    // In production (datacenter IP) the direct path can't reach YouTube, so try
    // the third-party API first; in dev the direct path is free and fast, so try
    // it first and only spend an API call if it fails. Either way we fall back
    // to the other resolver.
    const resolvers =
      process.env.NODE_ENV === "production"
        ? [resolveViaRapidApi, resolveDirect]
        : [resolveDirect, resolveViaRapidApi];

    let target: URL | undefined;
    for (const resolve of resolvers) {
      target = await resolve(v, req.log);
      if (target) break;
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
