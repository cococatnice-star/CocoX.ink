#!/usr/bin/env node
// CocoX home proxy relay.
//
// Run this on a home computer (a normal residential internet connection).
// The CocoX server routes its YouTube requests through this relay, so they
// egress from your home IP instead of the datacenter IP that YouTube blocks.
//
// It only ever forwards requests to YouTube/Google media hosts, and it requires
// a secret key, so it is NOT an open proxy.
//
// Usage:
//   node relay.mjs
// then expose it with a free tunnel, e.g.:
//   cloudflared tunnel --url http://localhost:8787
// Give the CocoX agent the printed RELAY KEY and your public tunnel URL.

import http from "node:http";
import crypto from "node:crypto";
import { Readable, pipeline } from "node:stream";

// A home relay should never die from a transient network hiccup (a viewer
// seeking/closing a video drops the connection mid-stream all the time). Log
// and keep running instead of letting an unhandled error take the whole
// process down — that was the cause of YouTube "randomly" stopping working.
process.on("uncaughtException", (err) => {
  console.error("[relay] ignored error:", (err && err.message) || err);
});
process.on("unhandledRejection", (err) => {
  console.error("[relay] ignored rejection:", (err && err.message) || err);
});

const PORT = Number(process.env.PORT || 8787);
let KEY = process.env.COCOX_RELAY_KEY;
if (!KEY) KEY = crypto.randomBytes(24).toString("hex");

// Only forward to YouTube/Google media hosts — keeps this from being abused as
// a general-purpose open proxy.
const ALLOW = [
  /(^|\.)googlevideo\.com$/i,
  /(^|\.)youtube\.com$/i,
  /(^|\.)googleapis\.com$/i,
  /(^|\.)ytimg\.com$/i,
  /(^|\.)google\.com$/i,
];
function allowed(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && ALLOW.some((re) => re.test(url.hostname));
  } catch {
    return false;
  }
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

// Timeout guards the connect/headers phase only; it's cleared as soon as the
// response resolves, so streaming a long video body is never interrupted.
async function fetchOnce(url, method, headers, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    return await fetch(url, { method, headers, body, redirect: "manual", signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Follow redirects manually so every hop stays inside the allowlist.
async function fetchFollow(url, method, headers, body) {
  let current = url;
  for (let i = 0; i < 6; i++) {
    if (!allowed(current)) throw new Error("host not allowed");
    const res = await fetchOnce(current, method, headers, body);
    if (res.status < 300 || res.status >= 400) return res;
    const loc = res.headers.get("location");
    await res.body?.cancel?.();
    if (!loc) return res;
    current = new URL(loc, current).toString();
  }
  throw new Error("too many redirects");
}

const server = http.createServer(async (req, res) => {
  // Swallow socket-level errors on the request/response so a dropped
  // connection can never bubble up as an unhandled 'error' event.
  req.on("error", () => {});
  res.on("error", () => {});
  try {
    if (req.method !== "POST" || req.headers["x-relay-key"] !== KEY) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    const target = String(req.headers["x-relay-url"] || "");
    const method = String(req.headers["x-relay-method"] || "GET");
    let headers = {};
    try {
      headers = JSON.parse(
        Buffer.from(String(req.headers["x-relay-headers"] || ""), "base64").toString(),
      );
    } catch {
      headers = {};
    }
    if (!allowed(target)) {
      res.writeHead(400);
      res.end("bad target");
      return;
    }
    // Drop hop-by-hop headers and force identity encoding so content-length
    // stays accurate when we pass the response back.
    const fwd = {};
    for (const [k, v] of Object.entries(headers)) {
      const lk = k.toLowerCase();
      if (["host", "content-length", "connection", "accept-encoding"].includes(lk)) continue;
      fwd[k] = v;
    }
    fwd["accept-encoding"] = "identity";

    const reqBody = method === "GET" || method === "HEAD" ? undefined : await readBody(req);
    const upstream = await fetchFollow(target, method, fwd, reqBody);

    const outHeaders = {};
    upstream.headers.forEach((v, k) => {
      const lk = k.toLowerCase();
      if (["content-encoding", "transfer-encoding", "connection"].includes(lk)) return;
      outHeaders[k] = v;
    });
    res.writeHead(upstream.status, outHeaders);
    if (upstream.body) {
      // Stream the body, but tolerate the client (or upstream) dropping the
      // connection mid-video — normal when a viewer seeks, pauses, or closes
      // the tab. pipeline() routes any such error to the callback and tears the
      // streams down cleanly, instead of throwing an unhandled 'error' that
      // would crash the whole relay.
      pipeline(Readable.fromWeb(upstream.body), res, () => {
        /* connection ended early; nothing to do */
      });
    } else {
      res.end();
    }
  } catch (e) {
    if (!res.headersSent) res.writeHead(502);
    res.end("relay error: " + (e && e.message ? e.message : "unknown"));
  }
});

server.on("clientError", (_err, socket) => {
  if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
});

server.listen(PORT, () => {
  console.log("");
  console.log("  CocoX home proxy is running.");
  console.log("  Local address : http://localhost:" + PORT);
  console.log("  RELAY KEY     : " + KEY);
  console.log("");
  console.log("  Next: expose it with a free tunnel, e.g.");
  console.log("    cloudflared tunnel --url http://localhost:" + PORT);
  console.log("  then give the CocoX agent the RELAY KEY above and the");
  console.log("  https://...trycloudflare.com URL the tunnel prints.");
  console.log("");
});
