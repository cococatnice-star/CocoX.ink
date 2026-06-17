import { Router, type IRouter } from "express";
import { lookup } from "node:dns/promises";
import net from "node:net";

const router: IRouter = Router();

const PROXY_PATH = "/api/proxy";
const REQUEST_TIMEOUT_MS = 15000;
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_REDIRECTS = 5;

function ipIsBlocked(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true; // this-net, private, loopback
    if (a === 169 && b === 254) return true; // link-local + cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // private
    if (a === 192 && b === 168) return true; // private
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast + reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true; // loopback / unspecified
    if (lower.startsWith("fe80")) return true; // link-local
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique-local
    // IPv4-mapped IPv6 (::ffff:a.b.c.d)
    const mapped = lower.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return ipIsBlocked(mapped[1]);
    return false;
  }
  return true;
}

async function assertSafeHost(hostname: string): Promise<void> {
  // Direct IP literal in the URL.
  if (net.isIP(hostname)) {
    if (ipIsBlocked(hostname)) {
      throw new Error("Blocked host");
    }
    return;
  }
  const lc = hostname.toLowerCase();
  if (lc === "localhost" || lc.endsWith(".localhost") || lc.endsWith(".local")) {
    throw new Error("Blocked host");
  }
  const records = await lookup(hostname, { all: true });
  if (records.length === 0) throw new Error("Could not resolve host");
  for (const record of records) {
    if (ipIsBlocked(record.address)) {
      throw new Error("Blocked host");
    }
  }
}

interface SafeFetchOptions {
  method?: string;
  body?: Buffer;
}

async function safeFetch(
  start: URL,
  headers: Record<string, string>,
  options: SafeFetchOptions = {},
) {
  let current = start;
  let method = options.method ?? "GET";
  let body = options.body;
  const hdrs: Record<string, string> = { ...headers };
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    await assertSafeHost(current.hostname);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(current.toString(), {
        method,
        headers: { ...hdrs, Referer: current.origin },
        body:
          method === "GET" || method === "HEAD" || !body
            ? undefined
            : new Uint8Array(body),
        redirect: "manual",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) return { response, finalUrl: current };
      current = new URL(location, current);
      if (current.protocol !== "http:" && current.protocol !== "https:") {
        throw new Error("Blocked redirect protocol");
      }
      // 303, and 301/302 on POST, become a bodyless GET per browser behavior.
      if (
        response.status === 303 ||
        ((response.status === 301 || response.status === 302) &&
          method === "POST")
      ) {
        method = "GET";
        body = undefined;
        delete hdrs["Content-Type"];
      }
      continue;
    }
    return { response, finalUrl: current };
  }
  throw new Error("Too many redirects");
}

function readRawBody(req: import("express").Request): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const timer = setTimeout(() => {
      finish(() => {
        reject(new Error("Request body read timed out"));
        req.destroy();
      });
    }, REQUEST_TIMEOUT_MS);
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        finish(() => {
          reject(new Error("Request body too large"));
          req.destroy();
        });
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => finish(() => resolve(Buffer.concat(chunks))));
    req.on("aborted", () =>
      finish(() => reject(new Error("Request aborted by client"))),
    );
    req.on("close", () => finish(() => reject(new Error("Request closed"))));
    req.on("error", (err) => finish(() => reject(err)));
  });
}

function proxify(absoluteUrl: string): string {
  return `${PROXY_PATH}?url=${encodeURIComponent(absoluteUrl)}`;
}

function rewriteHtml(html: string, base: URL): string {
  const resolve = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (
      !trimmed ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("data:") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("javascript:") ||
      trimmed.startsWith("mailto:") ||
      trimmed.startsWith("tel:")
    ) {
      return null;
    }
    try {
      return new URL(trimmed, base).toString();
    } catch {
      return null;
    }
  };

  // Rewrite href/src/action attributes to route through the proxy.
  html = html.replace(
    /(\s(?:href|src|action|poster|data-src)\s*=\s*)(["'])(.*?)\2/gi,
    (match, attr: string, quote: string, value: string) => {
      const abs = resolve(value);
      if (!abs) return match;
      return `${attr}${quote}${proxify(abs)}${quote}`;
    },
  );

  // Rewrite srcset (comma-separated list of url + descriptor).
  html = html.replace(
    /(\ssrcset\s*=\s*)(["'])(.*?)\2/gi,
    (match, attr: string, quote: string, value: string) => {
      const rewritten = value
        .split(",")
        .map((part) => {
          const seg = part.trim();
          if (!seg) return seg;
          const [url, ...descriptor] = seg.split(/\s+/);
          const abs = resolve(url);
          if (!abs) return seg;
          return [proxify(abs), ...descriptor].join(" ");
        })
        .join(", ");
      return `${attr}${quote}${rewritten}${quote}`;
    },
  );

  // Inject a script that routes JS-initiated navigations and data requests
  // through the proxy too, so dynamic (XHR/fetch/SPA) traffic doesn't escape
  // back to our own origin (which would 404) or get blocked by CORS.
  const injected = `<script>(function(){
    var P=${JSON.stringify(PROXY_PATH)};
    var BASE=${JSON.stringify(base.toString())};
    function abs(u){try{return new URL(u,BASE).toString();}catch(e){return null;}}
    function isProxied(u){return typeof u==="string"&&u.indexOf(P+"?url=")===0;}
    function looksHttp(u){return /^https?:/i.test(u)||u.charAt(0)==="/"||(typeof u==="string"&&!/^[a-z]+:/i.test(u));}
    function px(u){
      if(u==null)return u;
      if(typeof u!=="string")return u;
      if(isProxied(u))return u;
      if(u.charAt(0)==="#"||/^(data|blob|javascript|mailto|tel):/i.test(u))return u;
      var a=abs(u);return a?(P+"?url="+encodeURIComponent(a)):u;
    }
    // window.open -> open in same frame through proxy
    try{
      var _open=window.open;
      window.open=function(u){return _open.call(window,u?px(u):u,"_self");};
    }catch(e){}
    // fetch. Rewriting a Request object is delicate: passing a Request as init
    // to "new Request(url, req)" throws for streaming bodies (needs duplex) and
    // otherwise silently drops the POST body, which breaks SPA APIs (e.g.
    // YouTube search) and makes the app think it is offline. So for Request
    // inputs we read the body bytes first and rebuild the Request faithfully.
    try{
      var _fetch=window.fetch;
      if(_fetch){
        window.fetch=function(input,init){
          try{
            if(typeof input==="string"){return _fetch.call(window,px(input),init);}
            if(typeof Request!=="undefined"&&input instanceof Request){
              var nu=px(input.url);
              if(nu===input.url)return _fetch.call(window,input,init);
              var hasBody=input.method!=="GET"&&input.method!=="HEAD";
              if(!hasBody){
                return _fetch.call(window,new Request(nu,{
                  method:input.method,headers:input.headers,
                  mode:"cors",credentials:input.credentials,
                  redirect:input.redirect,referrerPolicy:input.referrerPolicy
                }),init);
              }
              return input.clone().arrayBuffer().then(function(buf){
                return _fetch.call(window,new Request(nu,{
                  method:input.method,headers:input.headers,body:buf,
                  mode:"cors",credentials:input.credentials,
                  redirect:input.redirect,referrerPolicy:input.referrerPolicy
                }),init);
              });
            }
          }catch(e){}
          return _fetch.call(window,input,init);
        };
      }
    }catch(e){}
    // Block service worker registration: a SW intercepts network requests in
    // its own context (bypassing our patched fetch) and would try to reach the
    // real origin, breaking the proxy. Force the app onto the patched fetch path.
    try{
      if(navigator.serviceWorker){
        navigator.serviceWorker.register=function(){return Promise.reject(new Error("blocked"));};
      }
    }catch(e){}
    // XMLHttpRequest
    try{
      var _xopen=XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open=function(method,url){
        try{if(typeof url==="string"&&looksHttp(url))url=px(url);}catch(e){}
        return _xopen.apply(this,[method,url].concat([].slice.call(arguments,2)));
      };
    }catch(e){}
    // history API: keep SPA route changes inside the proxy URL space
    try{
      function wrapHist(name){
        var orig=history[name];
        history[name]=function(state,title,url){
          try{if(url!=null&&looksHttp(String(url)))url=px(String(url));}catch(e){}
          return orig.call(this,state,title,url);
        };
      }
      wrapHist("pushState");wrapHist("replaceState");
    }catch(e){}
    // location.assign / location.replace
    try{
      var _assign=window.location.assign.bind(window.location);
      var _replace=window.location.replace.bind(window.location);
      window.location.assign=function(u){return _assign(px(u));};
      window.location.replace=function(u){return _replace(px(u));};
    }catch(e){}
    // anchor clicks
    document.addEventListener("click",function(e){
      var el=e.target;
      while(el&&el.tagName!=="A")el=el.parentElement;
      if(el&&el.getAttribute){
        var h=el.getAttribute("href")||"";
        if(h&&!h.startsWith("#")&&!h.startsWith("javascript:")&&el.target!=="_blank"){
          if(!isProxied(h)){e.preventDefault();location.href=px(h);}
        }
      }
    },true);
  })();</script>`;

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => m + injected);
  } else {
    html = injected + html;
  }

  return html;
}

router.all("/proxy", async (req, res): Promise<void> => {
  const rawUrl = Array.isArray(req.query.url)
    ? req.query.url[0]
    : req.query.url;

  if (typeof rawUrl !== "string" || rawUrl.length === 0) {
    res.status(400).send("Missing url parameter");
    return;
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    res.status(400).send("Invalid url");
    return;
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    res.status(400).send("Only http and https are supported");
    return;
  }

  try {
    const method = req.method.toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD";
    const body = hasBody ? await readRawBody(req) : undefined;

    const headers: Record<string, string> = {
      "User-Agent":
        req.get("user-agent") ??
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
      Accept:
        req.get("accept") ??
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
    };
    const reqContentType = req.get("content-type");
    if (hasBody && reqContentType) headers["Content-Type"] = reqContentType;

    const { response: upstream, finalUrl } = await safeFetch(target, headers, {
      method,
      body,
    });

    // Strip headers that would block framing or break rendering through the proxy.
    res.removeHeader("X-Frame-Options");
    res.removeHeader("Content-Security-Policy");
    res.removeHeader("Content-Security-Policy-Report-Only");

    const contentType = upstream.headers.get("content-type") ?? "";

    if (contentType.includes("text/html")) {
      const html = await upstream.text();
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.status(upstream.status).send(rewriteHtml(html, finalUrl));
      return;
    }

    // Pass through everything else (CSS, JS, images, fonts, etc.) untouched.
    // Reject early on declared length, then stream while counting bytes so a
    // large chunked response can't be fully buffered before being rejected.
    const declared = Number(upstream.headers.get("content-length") ?? "0");
    if (declared > MAX_BODY_BYTES) {
      res.status(502).send("Resource too large to proxy");
      return;
    }
    if (contentType) res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(upstream.status);

    if (!upstream.body) {
      res.end();
      return;
    }

    const reader = upstream.body.getReader();
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > MAX_BODY_BYTES) {
            await reader.cancel();
            res.destroy();
            return;
          }
          if (!res.write(Buffer.from(value))) {
            await new Promise<void>((r) => res.once("drain", r));
          }
        }
      }
      res.end();
    } catch {
      res.destroy();
    }
  } catch (err) {
    req.log.error({ err, url: target.origin }, "Proxy fetch failed");
    res
      .status(502)
      .send(
        `<div style="font-family:sans-serif;color:#ccc;background:#1a1d24;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2rem"><h2 style="color:#2dd4ea">Couldn't load this site</h2><p style="opacity:.7;max-width:32rem">This page couldn't be reached through the proxy. Some sites (especially ones needing a login or heavy apps like TikTok) block proxying.</p></div>`,
      );
  }
});

export default router;
