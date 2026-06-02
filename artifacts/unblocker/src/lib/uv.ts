// Client-side bootstrap for the self-hosted Ultraviolet proxy engine.
//
// All assets are served same-origin under /api/* by the api-server:
//   - /api/uv/*       UV bundle, config, service worker
//   - /api/baremux/*  bare-mux client + shared worker
//   - /api/baremod/*  bare transport module (talks to /api/bare/)
//
// Flow: load the UV scripts, register the service worker (scope
// /api/uv/service/), then point bare-mux at our Bare server. Once ready, a URL
// is turned into an iframe src via __uv$config.encodeUrl.

interface UvConfig {
  prefix: string;
  encodeUrl: (url: string) => string;
  decodeUrl: (url: string) => string;
}

interface BareMuxConnectionInstance {
  setTransport: (path: string, args: unknown[]) => Promise<void>;
}

interface BareMuxNamespace {
  BareMuxConnection: new (worker: string) => BareMuxConnectionInstance;
}

declare global {
  interface Window {
    __uv$config?: UvConfig;
    BareMux?: BareMuxNamespace;
  }
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const selector = `script[data-uv="${src}"]`;
    const existing = document.querySelector<HTMLScriptElement>(selector);
    if (existing) {
      // Only trust a tag that finished loading; a stale/failed tag is removed
      // so the retry starts fresh. ensureUvReady serializes calls, so there is
      // never a concurrent in-flight load for the same src.
      if (existing.dataset.uvLoaded === "true") {
        resolve();
        return;
      }
      existing.remove();
    }
    const script = document.createElement("script");
    script.src = src;
    script.dataset.uv = src;
    script.onload = () => {
      script.dataset.uvLoaded = "true";
      resolve();
    };
    script.onerror = () => {
      script.remove();
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });
}

// Resolve once the freshly registered worker has reached "activated". Rejects
// if it becomes redundant (install failed) or never activates, so callers fail
// fast and can retry instead of hanging forever.
function waitForActivation(
  registration: ServiceWorkerRegistration,
): Promise<void> {
  if (registration.active) return Promise.resolve();
  const worker = registration.installing ?? registration.waiting;
  if (!worker) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error("Service worker activation timed out."));
    }, 15000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") {
        window.clearTimeout(timeout);
        resolve();
      } else if (worker.state === "redundant") {
        window.clearTimeout(timeout);
        reject(new Error("Service worker became redundant during activation."));
      }
    });
  });
}

let readyPromise: Promise<void> | null = null;

export function ensureUvReady(): Promise<void> {
  if (readyPromise) return readyPromise;

  readyPromise = (async () => {
    if (!("serviceWorker" in navigator)) {
      throw new Error("This browser does not support service workers.");
    }

    await loadScript("/api/uv/uv.bundle.js");
    await loadScript("/api/uv/uv.config.js");
    await loadScript("/api/baremux/index.js");

    const registration = await navigator.serviceWorker.register(
      "/api/uv/sw.js",
      { scope: "/api/uv/service/" },
    );
    await waitForActivation(registration);

    if (!window.BareMux) {
      throw new Error("bare-mux failed to load.");
    }
    const connection = new window.BareMux.BareMuxConnection(
      "/api/baremux/worker.js",
    );
    const bareUrl = `${location.origin}/api/bare/`;
    await connection.setTransport("/api/baremod/index.mjs", [bareUrl]);
  })().catch((err) => {
    // Allow a later retry if setup failed.
    readyPromise = null;
    throw err;
  });

  return readyPromise;
}

// Turn user input into a destination URL: full URLs and bare domains pass
// through; everything else becomes a Google search (UV carries cookies, so
// Google works properly through it).
export function toTarget(input: string): string {
  const v = input.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[^\s/]+\.[^\s/]{2,}/.test(v) && !v.includes(" ")) return `https://${v}`;
  return `https://www.google.com/search?q=${encodeURIComponent(v)}`;
}

export function encodeUvUrl(target: string): string {
  const config = window.__uv$config;
  if (!config) throw new Error("Ultraviolet is not initialized.");
  return config.prefix + config.encodeUrl(target);
}
