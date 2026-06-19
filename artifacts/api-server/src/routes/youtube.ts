import { Router, type IRouter, type Request } from "express";
import { Innertube, UniversalCache, Platform } from "youtubei.js";
import vm from "node:vm";

const router: IRouter = Router();

// YouTube blocks server-to-server requests from datacenter IPs (our deployment),
// returning no stream data for any client. The fix is a "home proxy" relay
// running on a residential connection: when YT_RELAY_URL / YT_RELAY_KEY are set,
// every YouTube request (player API *and* media bytes) is tunneled through it so
// it egresses from the home IP. The googlevideo media URL is then locked to that
// same home IP and we fetch it through the same relay, so the IP matches. Without
// the relay configured (e.g. in dev, which is not a datacenter IP) we fetch
// directly. See tools/cocox-home-proxy/.
const RELAY_URL = process.env.YT_RELAY_URL;
const RELAY_KEY = process.env.YT_RELAY_KEY;

const ytFetch = async (
  input: Parameters<typeof fetch>[0],
  init?: RequestInit,
): Promise<Response> => {
  if (!RELAY_URL || !RELAY_KEY) return fetch(input, init);
  const req = new Request(input, init);
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => {
    headers[k] = v;
  });
  const body =
    req.method === "GET" || req.method === "HEAD"
      ? undefined
      : new Uint8Array(await req.arrayBuffer());
  // Guard the connect/headers phase with a timeout so a flaky home tunnel can't
  // hang a request forever. Cleared once headers arrive, so it never aborts an
  // in-progress media stream.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    return await fetch(RELAY_URL, {
      method: "POST",
      headers: {
        "x-relay-key": RELAY_KEY,
        "x-relay-url": req.url,
        "x-relay-method": req.method,
        "x-relay-headers": Buffer.from(JSON.stringify(headers)).toString(
          "base64",
        ),
      },
      body,
      // The relay returns the target's status (incl. 3xx) directly; don't let
      // our POST follow a target redirect against the relay's own origin.
      redirect: "manual",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
};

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
// (needed to decipher stream URLs), so we do it once and reuse it. All of its
// network goes through ytFetch (the home relay when configured). If creation
// fails (e.g. YouTube briefly blocks the IP) we retry on the next call rather
// than caching a broken instance.
let innertubePromise: Promise<Innertube> | null = null;
function getInnertube(): Promise<Innertube> {
  if (!innertubePromise) {
    innertubePromise = Innertube.create({
      cache: new UniversalCache(false),
      generate_session_locally: true,
      fetch: ytFetch as unknown as typeof fetch,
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
// node:vm), so treat them as untrusted. Only ever accept https YouTube media
// hosts — this keeps the stream endpoint from becoming an SSRF primitive.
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
// redirects. We follow manually and re-validate every hop against
// asYouTubeMediaUrl, so a crafted 30x Location can't escape to another host.
// Goes through ytFetch so media bytes use the home relay when configured.
async function fetchYouTubeMedia(
  target: URL,
  init: RequestInit,
): Promise<Response> {
  const MAX_REDIRECTS = 5;
  let current = target;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await ytFetch(current, { ...init, redirect: "manual" });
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

// A deciphered URL is not proof of playability — some clients hand back URLs
// that 403 on fetch. Probe with a tiny range request and only commit a URL whose
// bytes actually flow.
async function probePlayable(target: URL): Promise<boolean> {
  const probe = await fetchYouTubeMedia(target, {
    headers: { Range: "bytes=0-1" },
  });
  await probe.body?.cancel();
  return probe.ok || probe.status === 206;
}

// Resolve a *playable* progressive (video+audio) URL for a video id. YouTube
// gates clients differently, so we try several in order; mobile clients return
// directly-fetchable URLs and work from most IPs, so try them first.
async function resolveStreamUrl(
  yt: Innertube,
  v: string,
  log: Request["log"],
): Promise<URL | undefined> {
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
    // A long-running server can hold a stale player/session (YouTube rotates its
    // player JS), which breaks deciphering until the client is rebuilt.
    innertubePromise = null;
    yt = await getInnertube();
    target = await resolveStreamUrl(yt, v, log);
  }
  return target;
}

// Copy an upstream media/segment response to the client: pass through the
// status and the headers a <video>/HLS player needs, force no-store, then pump
// the body with backpressure so a slow client can't balloon memory.
async function pipeUpstream(
  res: import("express").Response,
  upstream: Response,
): Promise<void> {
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
}

// GET /api/youtube/stream?v=VIDEO_ID -> the video bytes, streamed from the
// server so the browser only ever talks to cocox.ink. Honors HTTP Range so the
// <video> element can seek and start playing before the whole file arrives.
// This is the progressive (single combined file) path: it only works for short
// videos that YouTube still offers as a combined audio+video format. Long
// videos (10min, 1hr) have no combined format, so the client uses the HLS path
// below and only falls back here when HLS is unavailable.
router.get("/youtube/stream", async (req, res): Promise<void> => {
  const v = Array.isArray(req.query.v) ? req.query.v[0] : req.query.v;
  if (typeof v !== "string" || !ID_RE.test(v)) {
    res.status(400).send("Invalid video id");
    return;
  }

  try {
    const target = await resolveDirect(v, req.log);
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

    await pipeUpstream(res, upstream);
  } catch (err) {
    req.log.error({ err, v }, "YouTube stream failed");
    if (!res.headersSent) res.status(502).send("Stream failed");
    else res.destroy();
  }
});

// --- HLS path: works for videos of ANY length ----------------------------
// YouTube only offers a combined audio+video file for short videos; long ones
// are split into separate adaptive streams. Rather than mux them server-side,
// we use the HLS manifest YouTube already publishes (a master .m3u8 listing
// muxed variant playlists -> segments). hls.js in the browser plays it and
// only downloads the segments actually watched, which is also much kinder to
// the home relay's bandwidth on a 1hr video.
//
// Every URL inside those manifests is an IP-locked googlevideo URL, so the
// browser can't fetch them directly (wrong IP + school filter). We proxy all
// three levels (master -> variant -> segment) through the relay and rewrite
// each URL to point back at our own endpoints.

function b64urlEncode(s: string): string {
  return Buffer.from(s, "utf8").toString("base64url");
}
function b64urlDecode(s: string): string {
  return Buffer.from(s, "base64url").toString("utf8");
}

// Rewrite one manifest URI (absolute or relative) to a same-origin proxy URL.
function rewriteUri(rawUri: string, baseUrl: string, endpoint: string): string {
  const abs = new URL(rawUri, baseUrl).toString();
  return `/api/youtube/${endpoint}?u=${b64urlEncode(abs)}`;
}

// Rewrite every resource URL in an m3u8 so it routes back through us. In a
// master playlist all children are variant/audio playlists; in a media
// playlist all children are segments (incl. EXT-X-MAP init + EXT-X-KEY).
function rewritePlaylist(
  text: string,
  baseUrl: string,
  kind: "master" | "media",
): string {
  const endpoint = kind === "master" ? "hls-variant" : "hls-seg";
  return text
    .split(/\r?\n/)
    .map((line) => {
      if (line.length === 0) return line;
      if (line.startsWith("#")) {
        // Tags like EXT-X-MEDIA / EXT-X-MAP / EXT-X-KEY carry URI="..." attrs.
        return line.replace(
          /URI="([^"]+)"/g,
          (_m, uri: string) => `URI="${rewriteUri(uri, baseUrl, endpoint)}"`,
        );
      }
      // A bare line is a resource URL (variant playlist or segment).
      return rewriteUri(line, baseUrl, endpoint);
    })
    .join("\n");
}

// Resolve the HLS master manifest URL for a video. Not all clients expose one,
// so try the clients that reliably do. The URL is not ciphered, so no decipher
// step is needed.
async function resolveHlsManifest(
  yt: Innertube,
  v: string,
  log: Request["log"],
): Promise<string | undefined> {
  const HLS_CLIENTS = ["IOS", "TV_EMBEDDED", "ANDROID", "MWEB", "WEB"] as const;
  for (const client of HLS_CLIENTS) {
    try {
      const info = await yt.getInfo(v, { client });
      const url = info.streaming_data?.hls_manifest_url;
      if (url && asYouTubeMediaUrl(url)) return url;
    } catch (err) {
      log.warn({ err, client, v }, "YouTube HLS client attempt failed");
    }
  }
  return undefined;
}

async function resolveHls(
  v: string,
  log: Request["log"],
): Promise<string | undefined> {
  let yt = await getInnertube();
  let url = await resolveHlsManifest(yt, v, log);
  if (!url) {
    innertubePromise = null;
    yt = await getInnertube();
    url = await resolveHlsManifest(yt, v, log);
  }
  return url;
}

// GET /api/youtube/hls?v=VIDEO_ID -> rewritten master playlist.
router.get("/youtube/hls", async (req, res): Promise<void> => {
  const v = Array.isArray(req.query.v) ? req.query.v[0] : req.query.v;
  if (typeof v !== "string" || !ID_RE.test(v)) {
    res.status(400).send("Invalid video id");
    return;
  }
  try {
    const manifestUrl = await resolveHls(v, req.log);
    const master = asYouTubeMediaUrl(manifestUrl);
    if (!master) {
      req.log.error({ v }, "No HLS manifest found");
      res.status(502).send("No HLS manifest");
      return;
    }
    const upstream = await fetchYouTubeMedia(master, {});
    if (!upstream.ok) {
      await upstream.body?.cancel();
      res.status(502).send("HLS manifest fetch failed");
      return;
    }
    const text = await upstream.text();
    res.status(200);
    res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
    res.setHeader("Cache-Control", "no-store");
    res.send(rewritePlaylist(text, master.toString(), "master"));
  } catch (err) {
    req.log.error({ err, v }, "YouTube HLS failed");
    if (!res.headersSent) res.status(502).send("HLS failed");
    else res.destroy();
  }
});

// GET /api/youtube/hls-variant?u=B64URL -> rewritten media (variant) playlist.
router.get("/youtube/hls-variant", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.query.u) ? req.query.u[0] : req.query.u;
  const target =
    typeof raw === "string" ? asYouTubeMediaUrl(b64urlDecode(raw)) : null;
  if (!target) {
    res.status(400).send("Invalid url");
    return;
  }
  try {
    const upstream = await fetchYouTubeMedia(target, {});
    if (!upstream.ok) {
      await upstream.body?.cancel();
      res.status(502).send("HLS variant fetch failed");
      return;
    }
    const text = await upstream.text();
    res.status(200);
    res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
    res.setHeader("Cache-Control", "no-store");
    res.send(rewritePlaylist(text, target.toString(), "media"));
  } catch (err) {
    req.log.error({ err }, "YouTube HLS variant failed");
    if (!res.headersSent) res.status(502).send("HLS variant failed");
    else res.destroy();
  }
});

// GET /api/youtube/hls-seg?u=B64URL -> raw segment bytes (Range honored).
router.get("/youtube/hls-seg", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.query.u) ? req.query.u[0] : req.query.u;
  const target =
    typeof raw === "string" ? asYouTubeMediaUrl(b64urlDecode(raw)) : null;
  if (!target) {
    res.status(400).send("Invalid url");
    return;
  }
  try {
    const range = req.get("range");
    const upstream = await fetchYouTubeMedia(target, {
      headers: range ? { Range: range } : {},
    });
    if (!upstream.ok && upstream.status !== 206) {
      await upstream.body?.cancel();
      res.status(502).send("HLS segment error");
      return;
    }
    await pipeUpstream(res, upstream);
  } catch (err) {
    req.log.error({ err }, "YouTube HLS segment failed");
    if (!res.headersSent) res.status(502).send("HLS segment failed");
    else res.destroy();
  }
});

export default router;
