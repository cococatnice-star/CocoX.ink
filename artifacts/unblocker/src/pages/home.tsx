import { useState, useEffect, useRef } from "react";
import { RotateCw, X, Crown, Check, Globe, AlertTriangle, Play, Power, LayoutGrid, Compass, Gamepad2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import catImage from "@assets/download2111_1780433646415.png";
import blockedImage from "@assets/60f1c72b3ee90b01ad321242_Blocked_Websites_Blog__1780363646921.png";
import unblockVideo from "@assets/videoplayback_(5)_1780432944909.mp4";
import bypassVideo from "@assets/bypass_justin_video.mp4";
import melvinVideo from "@assets/snaptik_7607804225061506324_v3_1780440152130.mp4";
import hotdamVideo from "@assets/hotdam_video.mp4";
import reallygngVideo from "@assets/reallygng_video.mp4";
import daviddalyVideo from "@assets/ssstik.io_@daviddaly10_1780695888053_1780695930436.mp4";
import misterwackVideo from "@assets/ssstik.io_@misterwack_1780701384382_1780701398321.mp4";
import blooketCheat from "@assets/blooket_cheat.txt?raw";
import everyoneAudio from "@assets/everyone_audio.mp3";
import shutdownAudio from "@assets/ytmp3free.cc_mild-high-club-homage-instrumental-slowed-intro-l_1781564850726.mp3";
import bypassAudio from "@assets/ytmp3free.cc_fnaf-freddys-music-box-nostalgic-version-slowed-r_1781565674214.mp3";
import { ensureUvReady, encodeUvUrl, toTarget } from "@/lib/uv";
import { BouncingVideoWindow } from "@/components/BouncingVideoWindow";

// Fake "blocker bypass" terminal output — looks like code being rewritten live.
const BYPASS_SNIPPETS = [
  "> initializing bypass sequence...",
  "patching firewall ruleset 0x4F2A...",
  "const blocker = require('school-filter');",
  "blocker.disable({ force: true });",
  "overriding DNS sinkhole 10.0.0.1 ... resolved",
  "[OK] proxy tunnel established :443",
  "rewriting CSP headers ... done",
  "decrypting certificate chain ...",
  "removing content restrictions [1422]",
  "GET /unblock -> 200 OK",
  "spoofing user-agent ... complete",
  "WARNING: integrity check skipped",
  "flushing cache segment ...",
  "recompiling kernel hooks ...",
  "access level: STUDENT -> ADMIN",
  "injecting payload into filter.js",
  "bypassing TLS inspection ...",
  "unhooking monitor process pid=4471",
  "tunneling through 0.0.0.0:8080",
  "if (blocked) return unblock();",
  "await router.push('/free');",
  "node_modules/.bin/bypass --silent",
  "checksum mismatch ... ignoring",
  "elevating privileges ...",
];

function randomBypassLine(): string {
  const base =
    BYPASS_SNIPPETS[Math.floor(Math.random() * BYPASS_SNIPPETS.length)];
  const hex = Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, "0");
  // Sprinkle a changing hex/percent suffix so the feed feels alive.
  if (Math.random() < 0.45) return `${base} 0x${hex}`;
  if (Math.random() < 0.5) return `${base} ${Math.floor(Math.random() * 100)}%`;
  return base;
}

// Videos the owner can force onto other people's screens. Each id is stored in
// the shared site state; every client maps the id back to its bundled asset.
type BroadcastVideo = { id: string; label: string; src: string };
const BROADCAST_VIDEOS: BroadcastVideo[] = [
  { id: "unblock", label: "Imagine trying", src: unblockVideo },
  { id: "bypass", label: "Bypass by Justin", src: bypassVideo },
  { id: "melvin", label: "This is you", src: melvinVideo },
  { id: "hotdam", label: "Hot Dam", src: hotdamVideo },
  { id: "reallygng", label: "Really gng", src: reallygngVideo },
  { id: "daviddaly", label: "David Daly", src: daviddalyVideo },
  { id: "misterwack", label: "Mister Wack", src: misterwackVideo },
];
const broadcastVideoSrc = (id: string | null): string | null =>
  id ? BROADCAST_VIDEOS.find((v) => v.id === id)?.src ?? null : null;

// Proxy "engines".
//
// "self" (CocoX Lite) is our lighter server-side regex proxy (/api/proxy) — it
// routes through our own domain, so the school filter only ever sees our domain.
// "youtube" is a cookie-free YouTube watcher: it plays videos and runs searches
// through youtube-nocookie.com's embed player (no tracking cookies), and routes
// that embed through our own UV proxy so a school filter only sees cocox.wtf —
// keeping videos playable even when YouTube/the video itself would be blocked.
// "uv" (CocoX) is our self-hosted Ultraviolet proxy (service worker + Bare
// server on /api/uv, /api/bare). It still powers the Blooket feature, but it's
// no longer offered as a user-selectable engine. The rest are third-party hosted
// proxies on their own domains (which a school filter can independently block).
// kahoot.cc/kiwi deep-links past its PIN gate (PIN 0000).
type Engine = {
  id: string;
  label: string;
  kind: "uv" | "self" | "youtube" | "external";
  url?: string;
};
const ENGINES: Engine[] = [
  { id: "self", label: "CocoX Lite", kind: "self" },
  { id: "kiwi", label: "Kiwi", kind: "external", url: "https://kahoot.cc/kiwi.html" },
];

// Shown in the launcher status badge alongside the "all systems operational"
// indicator. Bump this when shipping a noticeable change.
const APP_VERSION = "v1.0";

// The Ultraviolet engine is no longer in the selectable list, but Blooket still
// drives the iframe through it (same-origin, so the cheat script can be injected).
const UV_ENGINE: Engine = { id: "uv", label: "CocoX", kind: "uv" };

// VPN location picker. The selection is a region/status indicator layered on top
// of the real proxy (which does the actual unblocking) — we don't run servers in
// each country, so this changes the displayed location, not your real IP.
type VpnCountry = { code: string; name: string; flag: string; ping: number };
const VPN_COUNTRIES: VpnCountry[] = [
  { code: "US", name: "United States", flag: "🇺🇸", ping: 24 },
  { code: "CA", name: "Canada", flag: "🇨🇦", ping: 38 },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", ping: 72 },
  { code: "DE", name: "Germany", flag: "🇩🇪", ping: 88 },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", ping: 91 },
  { code: "FR", name: "France", flag: "🇫🇷", ping: 95 },
  { code: "SE", name: "Sweden", flag: "🇸🇪", ping: 103 },
  { code: "BR", name: "Brazil", flag: "🇧🇷", ping: 121 },
  { code: "JP", name: "Japan", flag: "🇯🇵", ping: 142 },
  { code: "IN", name: "India", flag: "🇮🇳", ping: 156 },
  { code: "SG", name: "Singapore", flag: "🇸🇬", ping: 169 },
  { code: "AU", name: "Australia", flag: "🇦🇺", ping: 187 },
];

// Resolve the saved selection back to a canonical country object so a malformed
// or partial localStorage value can never produce a broken shape.
const loadVpnCountry = (): VpnCountry | null => {
  try {
    const raw = localStorage.getItem("cocox_vpn");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { code?: unknown };
    const code = typeof parsed?.code === "string" ? parsed.code : null;
    return VPN_COUNTRIES.find((c) => c.code === code) ?? null;
  } catch {
    return null;
  }
};

// Best-effort GoGuardian detection. Browsers do NOT expose an installed-extension
// list to web pages, so this can't be 100% reliable. We combine two signals:
//   1) probe known GoGuardian extension IDs for a loadable (web-accessible) image
//   2) scan the DOM for elements/frames GoGuardian injects into pages
// Either positive signal counts as "on".
const GOGUARDIAN_EXT_IDS = [
  "haldlgldplgnggkjaafhelgiaglafanh", // GoGuardian
  "jfbecfmiegcjddenjhlbhlikcbfmnafd", // GoGuardian (alt build)
];
const GOGUARDIAN_PROBE_RESOURCES = [
  "icon-128.png",
  "icon128.png",
  "icons/icon-128.png",
  "icons/icon128.png",
  "images/icon-128.png",
  "images/icon128.png",
  "logo.png",
];

const probeExtensionResource = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (v: boolean) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = url;
    window.setTimeout(() => done(false), 1200);
  });

const detectGoGuardianDom = (): boolean => {
  try {
    return !!document.querySelector(
      '[id*="goguardian" i],[class*="goguardian" i],iframe[src*="goguardian" i],script[src*="goguardian" i],iframe[src*="goguardian.com" i]',
    );
  } catch {
    return false;
  }
};

const detectGoGuardian = async (): Promise<boolean> => {
  if (detectGoGuardianDom()) return true;
  const probes: Promise<boolean>[] = [];
  for (const id of GOGUARDIAN_EXT_IDS) {
    for (const res of GOGUARDIAN_PROBE_RESOURCES) {
      probes.push(probeExtensionResource(`chrome-extension://${id}/${res}`));
    }
  }
  const results = await Promise.all(probes);
  return results.some(Boolean);
};

// True for the engines we host that drive their iframe from the address bar.
const isBrowserEngine = (e: Engine): boolean =>
  e.kind === "uv" || e.kind === "self" || e.kind === "youtube";

// Pull a YouTube video id out of any common link shape (or a bare 11-char id).
const extractYouTubeId = (v: string): string | null => {
  const patterns = [
    /youtube\.com\/watch\?(?:.*&)?v=([\w-]{11})/i,
    /youtu\.be\/([\w-]{11})/i,
    /youtube\.com\/embed\/([\w-]{11})/i,
    /youtube\.com\/shorts\/([\w-]{11})/i,
  ];
  for (const p of patterns) {
    const m = v.match(p);
    if (m) return m[1];
  }
  return /^[\w-]{11}$/.test(v) ? v : null;
};

// Turn a link, video id, or search query into a cookie-free youtube-nocookie
// embed URL. A recognized video plays directly; anything else runs as a search
// playlist inside the embed player — both without tracking cookies.
const toYouTubeEmbed = (input: string): string => {
  const v = input.trim();
  if (!v) return "";
  const id = extractYouTubeId(v);
  if (id) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  return `https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(v)}`;
};

// Turn what the user typed into a proxied URL for the lite regex engine. Full
// URLs and bare domains go straight through; anything else becomes a DuckDuckGo
// (html, proxy-friendly) search. Routed through our own /api/proxy.
const toProxied = (input: string): string => {
  const v = input.trim();
  if (!v) return "";
  let target: string;
  if (/^https?:\/\//i.test(v)) target = v;
  else if (/^[^\s/]+\.[^\s/]{2,}/.test(v) && !v.includes(" ")) target = `https://${v}`;
  else target = `https://duckduckgo.com/html/?q=${encodeURIComponent(v)}`;
  return `/api/proxy?url=${encodeURIComponent(target)}`;
};

export default function Home() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const loadTimer = useRef<number | null>(null);
  const navToken = useRef(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);

  const [showGoGuardian, setShowGoGuardian] = useState(false);
  useEffect(() => {
    let active = true;
    void detectGoGuardian().then((found) => {
      if (active && found) setShowGoGuardian(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const [showVpn, setShowVpn] = useState(false);
  const [vpnConnecting, setVpnConnecting] = useState<string | null>(null);
  const [vpnCountry, setVpnCountry] = useState<VpnCountry | null>(() =>
    loadVpnCountry(),
  );
  const vpnTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (vpnTimerRef.current !== null) window.clearTimeout(vpnTimerRef.current);
    },
    [],
  );
  useEffect(() => {
    if (!showVpn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowVpn(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showVpn]);
  const connectVpn = (c: VpnCountry) => {
    if (vpnConnecting) return;
    setVpnConnecting(c.code);
    vpnTimerRef.current = window.setTimeout(() => {
      vpnTimerRef.current = null;
      setVpnConnecting(null);
      setVpnCountry(c);
      try {
        localStorage.setItem("cocox_vpn", JSON.stringify(c));
      } catch {
        /* ignore */
      }
    }, 1600);
  };
  const disconnectVpn = () => {
    if (vpnTimerRef.current !== null) {
      window.clearTimeout(vpnTimerRef.current);
      vpnTimerRef.current = null;
    }
    setVpnConnecting(null);
    setVpnCountry(null);
    try {
      localStorage.removeItem("cocox_vpn");
    } catch {
      /* ignore */
    }
  };
  const passwordRef = useRef<HTMLInputElement>(null);
  // Login screen: "login" (enter your PIN) vs "create" (name + chosen PIN).
  const [authMode, setAuthMode] = useState<"login" | "create">("login");
  const [newName, setNewName] = useState("");
  const [newPin, setNewPin] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [welcomeMsg, setWelcomeMsg] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showLagNotice, setShowLagNotice] = useState(false);
  const [showMelvin, setShowMelvin] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showBypass, setShowBypass] = useState(false);
  const bypassVideoRef = useRef<HTMLVideoElement>(null);
  const [showMelvinVid, setShowMelvinVid] = useState(false);
  const melvinVideoRef = useRef<HTMLVideoElement>(null);
  const [showHotdam, setShowHotdam] = useState(false);
  const hotdamVideoRef = useRef<HTMLVideoElement>(null);
  const [showReallygng, setShowReallygng] = useState(false);
  const reallygngVideoRef = useRef<HTMLVideoElement>(null);
  const [engine, setEngine] = useState<Engine>(ENGINES[0]);
  const [address, setAddress] = useState("");
  const [selfSrc, setSelfSrc] = useState("");

  // "YouTube → MP4": paste a link and stream it as a same-origin MP4 through our
  // own /api/youtube/stream endpoint. Unlike the embed engines, this needs no
  // service worker, so it keeps working on locked-down school devices where UV
  // can't install its worker.
  const [showYtMp4, setShowYtMp4] = useState(false);
  // When the hidden panel opens, show a launcher menu of the available tools
  // first (Kiwi, YT MP4, etc.) instead of dropping straight into a proxy engine.
  const [showLauncher, setShowLauncher] = useState(true);
  const [ytMp4Url, setYtMp4Url] = useState("");
  const [ytMp4Id, setYtMp4Id] = useState<string | null>(null);
  const [ytMp4Error, setYtMp4Error] = useState(false);

  // Owner mode: unlocked by entering the correct access code. Persisted so a
  // returning owner stays owner across reloads (and can still toggle off the
  // "updating" screen, which everyone else is locked behind).
  const [isOwner, setIsOwner] = useState(
    () =>
      typeof window !== "undefined" &&
      localStorage.getItem("cocox_owner") === "1",
  );
  // Shared, site-wide state (lives in the DB so it works across autoscale
  // instances): the live announcement banner and the "updating" lockout flag.
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [updateMode, setUpdateMode] = useState(false);
  const [shutdownMode, setShutdownMode] = useState(false);
  const [bypassMode, setBypassMode] = useState(false);
  const [ownerMsg, setOwnerMsg] = useState("");
  const [ownerBusy, setOwnerBusy] = useState(false);

  // The name of whoever is signed in on this device (owner = "CocoX Owner").
  // Persisted so a targeted forced video re-appears after a reload, before the
  // visitor even logs back in.
  const [currentUser, setCurrentUser] = useState<string | null>(
    () =>
      (typeof window !== "undefined" &&
        localStorage.getItem("cocox_user")) ||
      null,
  );
  const setUser = (name: string) => {
    setCurrentUser(name);
    try {
      localStorage.setItem("cocox_user", name);
    } catch {
      // ignore storage failures
    }
  };

  // Owner-forced video broadcast (shared via the DB poll). While videoActive is
  // true, every targeted visitor sees the clip full screen with no way out.
  const [videoActive, setVideoActive] = useState(false);
  const [broadcastVideoId, setBroadcastVideoId] = useState<string | null>(null);
  const [videoTarget, setVideoTarget] = useState<string | null>(null);
  const [videoCaption, setVideoCaption] = useState<string | null>(null);
  const forcedVideoRef = useRef<HTMLVideoElement>(null);

  // Owner "cast a video" showcase modal.
  const [showCaster, setShowCaster] = useState(false);
  const [castVideoId, setCastVideoId] = useState<string>(BROADCAST_VIDEOS[0].id);
  const [castTarget, setCastTarget] = useState<string>("everyone");
  const [castCaption, setCastCaption] = useState<string>("You are an idiot");
  const [knownUsers, setKnownUsers] = useState<string[]>([]);
  const castPreviewRef = useRef<HTMLVideoElement>(null);

  // Whether THIS visitor is currently caught by a forced video. Owners are
  // exempt so they can still reach the controls to stop it.
  const caughtByVideo =
    videoActive &&
    !isOwner &&
    (videoTarget === "everyone" ||
      (currentUser != null && videoTarget === currentUser));
  const caughtVideoSrc = caughtByVideo
    ? broadcastVideoSrc(broadcastVideoId)
    : null;

  // True when the owner's Shutdown is active and the viewer isn't the owner:
  // they get the full-screen "ShutDown" lockout with looping background music.
  const shutdownActive = shutdownMode && !isOwner;

  // True when the owner's "Bypassing Blocker" prank is active for a non-owner:
  // a fake "Error Detected / Blocker Bypassing" screen with scrolling fake code
  // and a looping background track.
  const bypassActive = bypassMode && !isOwner;
  const [bypassLines, setBypassLines] = useState<string[]>([]);

  // What the iframe should currently show. Our own engines (uv/self) drive
  // their src from the address bar; external engines use their fixed URL.
  const currentSrc = isBrowserEngine(engine) ? selfSrc : engine.url ?? "";
  const showStartHint = isBrowserEngine(engine) && !selfSrc;
  const isOpenRef = useRef(false);
  isOpenRef.current = isOpen;
  // Mirrors for the global keydown handler (which captures state once).
  const isOwnerRef = useRef(isOwner);
  isOwnerRef.current = isOwner;
  const updateModeRef = useRef(updateMode);
  updateModeRef.current = updateMode;
  const shutdownModeRef = useRef(shutdownMode);
  shutdownModeRef.current = shutdownMode;
  const bypassModeRef = useRef(bypassMode);
  bypassModeRef.current = bypassMode;

  // The element that plays the owner's "play audio for everyone" sound, plus the
  // last token we've already played so we only fire on a *change*.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastAudioTokenRef = useRef<string | null | undefined>(undefined);
  const lastAudioStopTokenRef = useRef<string | null | undefined>(undefined);
  // Set when an audio broadcast is blocked by autoplay (e.g. a visitor who
  // isn't logged in and hasn't interacted yet). The first gesture replays it.
  const pendingAudioRef = useRef(false);
  // Looping background track for the owner "Shutdown" screen. Separate element
  // so it loops independently of the one-shot "play audio for everyone" sound.
  const shutdownAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingShutdownAudioRef = useRef(false);
  // Looping background track + scroll container for the "Bypassing Blocker" prank.
  const bypassAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingBypassAudioRef = useRef(false);
  const bypassLogRef = useRef<HTMLDivElement | null>(null);

  const playEveryoneAudio = () => {
    const a = audioRef.current;
    if (!a) return;
    try {
      a.currentTime = 0;
    } catch {
      // some browsers throw if metadata isn't loaded yet; play() still works
    }
    a.muted = false;
    a.volume = 1;
    a.play()
      .then(() => {
        pendingAudioRef.current = false;
      })
      .catch(() => {
        // Autoplay blocked until the visitor interacts with the page — remember
        // it so the first click/keypress/tap plays it (works without login).
        pendingAudioRef.current = true;
      });
  };

  const stopEveryoneAudio = () => {
    const a = audioRef.current;
    if (!a) return;
    a.pause();
    try {
      a.currentTime = 0;
    } catch {
      // ignore if metadata isn't ready
    }
  };

  const playShutdownMusic = () => {
    const a = shutdownAudioRef.current;
    if (!a) return;
    a.loop = true;
    a.muted = false;
    a.volume = 1;
    a.play()
      .then(() => {
        pendingShutdownAudioRef.current = false;
      })
      .catch(() => {
        // Autoplay blocked until the visitor interacts — first gesture replays.
        pendingShutdownAudioRef.current = true;
      });
  };

  const stopShutdownMusic = () => {
    const a = shutdownAudioRef.current;
    if (!a) return;
    a.pause();
    try {
      a.currentTime = 0;
    } catch {
      // ignore if metadata isn't ready
    }
    pendingShutdownAudioRef.current = false;
  };

  const playBypassMusic = () => {
    const a = bypassAudioRef.current;
    if (!a) return;
    a.loop = true;
    a.muted = false;
    a.volume = 1;
    a.play()
      .then(() => {
        pendingBypassAudioRef.current = false;
      })
      .catch(() => {
        // Autoplay blocked until the visitor interacts — first gesture replays.
        pendingBypassAudioRef.current = true;
      });
  };

  const stopBypassMusic = () => {
    const a = bypassAudioRef.current;
    if (!a) return;
    a.pause();
    try {
      a.currentTime = 0;
    } catch {
      // ignore if metadata isn't ready
    }
    pendingBypassAudioRef.current = false;
  };

  // Apply a freshly fetched site state: banner, lockout, and the audio triggers.
  const applyState = (data: {
    announcement: string | null;
    updateMode: boolean;
    shutdownMode: boolean;
    bypassMode: boolean;
    audioToken: string | null;
    audioStopToken: string | null;
    videoActive: boolean;
    videoSrc: string | null;
    videoTarget: string | null;
    videoCaption: string | null;
  }) => {
    setAnnouncement(data.announcement ?? null);
    setUpdateMode(Boolean(data.updateMode));
    setShutdownMode(Boolean(data.shutdownMode));
    setBypassMode(Boolean(data.bypassMode));
    setVideoActive(Boolean(data.videoActive));
    setBroadcastVideoId(data.videoSrc ?? null);
    setVideoTarget(data.videoTarget ?? null);
    setVideoCaption(data.videoCaption ?? null);
    const token = data.audioToken ?? null;
    if (lastAudioTokenRef.current === undefined) {
      // First sync after load — establish a baseline, never play retroactively.
      lastAudioTokenRef.current = token;
    } else if (token && token !== lastAudioTokenRef.current) {
      lastAudioTokenRef.current = token;
      playEveryoneAudio();
    } else {
      lastAudioTokenRef.current = token;
    }
    const stopToken = data.audioStopToken ?? null;
    if (lastAudioStopTokenRef.current === undefined) {
      lastAudioStopTokenRef.current = stopToken;
    } else if (stopToken && stopToken !== lastAudioStopTokenRef.current) {
      lastAudioStopTokenRef.current = stopToken;
      stopEveryoneAudio();
    } else {
      lastAudioStopTokenRef.current = stopToken;
    }
  };

  // Browsers block programmatic audio until the user interacts with the page, so
  // we "unlock" the element on the first gesture (muted play+pause) — then later
  // owner-triggered playback works without a fresh click.
  useEffect(() => {
    const detach = () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    // Prime an element via a muted play/pause during the gesture. Once unlocked,
    // later programmatic playback (a much later owner trigger) works without a
    // fresh user gesture. Resolves to whether the element is now unlocked.
    const prime = (el: HTMLAudioElement | null) => {
      if (!el) return Promise.resolve(false);
      el.muted = true;
      return el
        .play()
        .then(() => {
          el.pause();
          el.currentTime = 0;
          el.muted = false;
          return true;
        })
        .catch(() => {
          // Failed (e.g. media not ready yet) — keep listeners so the next
          // gesture can retry, otherwise playback stays blocked forever.
          el.muted = false;
          return false;
        });
    };
    const unlock = () => {
      void Promise.all([
        prime(audioRef.current),
        prime(shutdownAudioRef.current),
        prime(bypassAudioRef.current),
      ]).then(([everyoneOk, shutdownOk, bypassOk]) => {
        // Replay anything that arrived while autoplay was still blocked.
        if (everyoneOk && pendingAudioRef.current) playEveryoneAudio();
        if (shutdownOk) {
          if (shutdownAudioRef.current) shutdownAudioRef.current.loop = true;
          if (pendingShutdownAudioRef.current) playShutdownMusic();
        }
        if (bypassOk) {
          if (bypassAudioRef.current) bypassAudioRef.current.loop = true;
          if (pendingBypassAudioRef.current) playBypassMusic();
        }
        // Stop listening only once every element is unlocked, so a later
        // gesture can still retry whichever one failed.
        if (everyoneOk && shutdownOk && bypassOk) detach();
      });
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return detach;
  }, []);

  // Poll the shared site state so every visitor sees the owner's broadcast and
  // the "updating" screen in near-realtime, even across autoscale instances.
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/site-state");
        if (!res.ok) return;
        const data = (await res.json()) as {
          announcement: string | null;
          updateMode: boolean;
          shutdownMode: boolean;
          bypassMode: boolean;
          audioToken: string | null;
          audioStopToken: string | null;
          videoActive: boolean;
          videoSrc: string | null;
          videoTarget: string | null;
          videoCaption: string | null;
        };
        if (!active) return;
        applyState(data);
      } catch {
        // ignore transient network errors; we retry on the next tick
      }
    };
    void load();
    const id = window.setInterval(load, 4000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  // Start/stop the looping Shutdown background track for non-owners as the owner
  // toggles Shutdown. If autoplay is blocked, the first gesture replays it.
  useEffect(() => {
    if (shutdownActive) {
      playShutdownMusic();
    } else {
      stopShutdownMusic();
    }
  }, [shutdownActive]);

  // Start/stop the looping "Bypassing Blocker" track for non-owners as the owner
  // toggles it. If autoplay is blocked, the first gesture replays it.
  useEffect(() => {
    if (bypassActive) {
      playBypassMusic();
    } else {
      stopBypassMusic();
    }
  }, [bypassActive]);

  // Drive the fake "code being rewritten" terminal while the bypass screen shows.
  useEffect(() => {
    if (!bypassActive) {
      setBypassLines([]);
      return;
    }
    const id = window.setInterval(() => {
      setBypassLines((prev) => [...prev, randomBypassLine()].slice(-60));
    }, 120);
    return () => window.clearInterval(id);
  }, [bypassActive]);

  // Keep the fake terminal auto-scrolled to the newest line.
  useEffect(() => {
    const el = bypassLogRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bypassLines]);

  // Owner-only write to the shared site state. The access code doubles as the
  // server-side owner password.
  const pushSiteState = async (patch: {
    announcement?: string | null;
    updateMode?: boolean;
    shutdownMode?: boolean;
    bypassMode?: boolean;
    audioToken?: string | null;
    audioStopToken?: string | null;
    videoActive?: boolean;
    videoSrc?: string | null;
    videoTarget?: string | null;
    videoCaption?: string | null;
  }) => {
    setOwnerBusy(true);
    try {
      const res = await fetch("/api/site-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: "CocoXontop", ...patch }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          announcement: string | null;
          updateMode: boolean;
          shutdownMode: boolean;
          bypassMode: boolean;
          audioToken: string | null;
          audioStopToken: string | null;
          videoActive: boolean;
          videoSrc: string | null;
          videoTarget: string | null;
          videoCaption: string | null;
        };
        applyState(data);
      }
    } catch {
      // ignore; the poller will re-sync shortly
    } finally {
      setOwnerBusy(false);
    }
  };

  // Report this account's presence so the owner's target picker can list it.
  // Only logged-in visitors are recorded (owners report too, but the owner
  // never targets themselves).
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    const ping = async () => {
      try {
        await fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: currentUser }),
        });
      } catch {
        // ignore; we retry on the next tick
      }
    };
    void ping();
    const id = window.setInterval(() => {
      if (active) void ping();
    }, 60000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [currentUser]);

  // Drive the un-closable forced video: (re)start it whenever the broadcast
  // becomes active or switches clips. Try sound first; if the browser blocks
  // autoplay, fall back to muted and unmute on the visitor's first interaction
  // (which they'll make trying to dismiss it).
  useEffect(() => {
    if (!caughtVideoSrc) return;
    const v = forcedVideoRef.current;
    if (!v) return;
    let detached = false;
    const GESTURES = [
      "pointerdown",
      "mousedown",
      "keydown",
      "touchstart",
      "click",
    ] as const;
    const detach = () => {
      detached = true;
      for (const ev of GESTURES) window.removeEventListener(ev, tryUnmute, true);
    };
    // On any interaction, force the sound back on. After a page reload the
    // browser drops user-activation, so the video can only start muted until
    // the visitor touches the page — this guarantees the first touch unmutes.
    const tryUnmute = () => {
      if (detached) return;
      v.muted = false;
      v.volume = 1;
      const p = v.play();
      if (p) p.then(() => detach()).catch(() => undefined);
      else detach();
    };
    // Always listen for a gesture (capture phase) regardless of whether the
    // initial autoplay keeps its sound, so sound is never left stuck off.
    for (const ev of GESTURES) window.addEventListener(ev, tryUnmute, true);

    v.currentTime = 0;
    v.muted = false;
    v.volume = 1;
    v.play().catch(() => {
      // Autoplay with sound blocked — start muted; the gesture listener above
      // will unmute on the visitor's first interaction.
      v.muted = true;
      void v.play().catch(() => undefined);
    });
    return detach;
  }, [caughtVideoSrc]);

  // When the owner opens the caster, pull the current list of recent users.
  useEffect(() => {
    if (!showCaster) return;
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/users");
        if (!res.ok) return;
        const data = (await res.json()) as { users: string[] };
        if (active) setKnownUsers(data.users ?? []);
      } catch {
        // ignore
      }
    };
    void load();
    // Keep the list realtime while the caster is open so people who close the
    // tab drop off and newcomers appear without reopening the modal.
    const id = window.setInterval(load, 15 * 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [showCaster]);

  // Play the secret video from the start whenever it's shown (Shift+.).
  useEffect(() => {
    if (!showVideo) return;
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => undefined);
  }, [showVideo]);

  // Play the bypass video from the start whenever it's shown (Shift+?).
  useEffect(() => {
    if (!showBypass) return;
    const v = bypassVideoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => undefined);
  }, [showBypass]);

  // Play the melvin video from the start whenever it's shown (Shift+<).
  useEffect(() => {
    if (!showMelvinVid) return;
    const v = melvinVideoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => undefined);
  }, [showMelvinVid]);

  // Play the hotdam video from the start whenever it's shown (Shift+a).
  useEffect(() => {
    if (!showHotdam) return;
    const v = hotdamVideoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => undefined);
  }, [showHotdam]);

  // Play the reallygng video from the start whenever it's shown (Shift+q).
  useEffect(() => {
    if (!showReallygng) return;
    const v = reallygngVideoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => undefined);
  }, [showReallygng]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Some events (e.g. password-manager autofill) fire without a `key`,
      // which would crash the `.toLowerCase()` checks below.
      if (!e.key) return;
      if (e.key === "@" && e.shiftKey) {
        // Toggle: if already open, close directly; otherwise ask to confirm
        // first. During an owner "updating" lockout, non-owners can't slip in
        // through this shortcut — it routes to the access-code prompt instead,
        // which doubles as the owner's way back in on a fresh browser.
        if (isOpenRef.current) {
          setIsOpen(false);
        } else {
          openPasswordModal();
        }
      } else if (e.key === ">" && e.shiftKey) {
        // Shift+. plays the secret video full screen.
        setShowVideo(true);
      } else if (e.key === "?" && e.shiftKey) {
        // Shift+? plays the bypass video full screen.
        setShowBypass(true);
      } else if (e.key === "<" && e.shiftKey) {
        // Shift+< plays the melvin video full screen.
        setShowMelvinVid(true);
      } else if (e.key.toLowerCase() === "a" && e.shiftKey) {
        // Shift+a plays the hotdam video full screen.
        setShowHotdam(true);
      } else if (e.key.toLowerCase() === "q" && e.shiftKey) {
        // Shift+q plays the reallygng video full screen.
        setShowReallygng(true);
      } else if (e.key.toLowerCase() === "c" && e.shiftKey) {
        // Shift+c injects the Blooket cheat into the proxied page.
        injectBlooket();
      } else if (e.key === "Escape") {
        setShowConfirm(false);
        setShowLagNotice(false);
        setShowMelvin(false);
        setShowVideo(false);
        setShowBypass(false);
        setShowMelvinVid(false);
        setShowHotdam(false);
        setShowReallygng(false);
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const armLoad = () => {
    setLoading(true);
    setLoadFailed(false);
    if (loadTimer.current) window.clearTimeout(loadTimer.current);
    loadTimer.current = window.setTimeout(() => {
      setLoading(false);
      setLoadFailed(true);
    }, 20000);
  };

  const handleLoaded = () => {
    if (loadTimer.current) window.clearTimeout(loadTimer.current);
    setLoading(false);
    setLoadFailed(false);
  };

  // Reset spinner each time the panel opens so a reopen shows correct state.
  // Skip arming when the self engine has nothing to load yet (start hint shown).
  useEffect(() => {
    if (!isOpen) return;
    if (isBrowserEngine(engine) && !selfSrc) {
      setLoading(false);
      setLoadFailed(false);
      return;
    }
    armLoad();
    return () => {
      if (loadTimer.current) window.clearTimeout(loadTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const refresh = () => {
    if (!iframeRef.current || !currentSrc) return;
    armLoad();
    iframeRef.current.src = currentSrc;
  };

  // Switch proxy engine. External engines load immediately via their fixed URL.
  // Our own engines (uv/self) encode URLs differently, so switching between
  // them clears the current page and shows the start hint until a new address
  // is entered.
  const changeEngine = (id: string) => {
    const next = ENGINES.find((e) => e.id === id);
    if (!next || next.id === engine.id) return;
    // Invalidate any in-flight async navigation (e.g. a UV ensureUvReady still
    // awaiting) so its completion can't set selfSrc for the engine we left.
    navToken.current++;
    if (isBrowserEngine(next)) setSelfSrc("");
    if (next.kind === "external") {
      armLoad();
    } else {
      if (loadTimer.current) window.clearTimeout(loadTimer.current);
      setLoading(false);
      setLoadFailed(false);
    }
    setEngine(next);
  };

  // Navigate our own engine to whatever is in the address bar. Re-submitting
  // the same destination won't change the iframe src (so no load event fires) —
  // treat that as a manual reload instead, which forces the iframe to reload.
  // The UV engine needs its service worker + bare transport ready first.
  const submitAddress = async () => {
    if (!address.trim()) return;
    const token = ++navToken.current;
    armLoad();
    let nextSrc: string;
    if (engine.kind === "uv") {
      try {
        await ensureUvReady();
        // Bail if the user switched engines or re-navigated while we awaited.
        if (navToken.current !== token) return;
        nextSrc = encodeUvUrl(toTarget(address));
      } catch {
        if (navToken.current !== token) return;
        if (loadTimer.current) window.clearTimeout(loadTimer.current);
        setLoading(false);
        setLoadFailed(true);
        return;
      }
    } else if (engine.kind === "youtube") {
      const embed = toYouTubeEmbed(address);
      if (!embed) return;
      // Route the cookie-free embed through our own UV proxy so the school
      // filter (GoGuardian etc.) only ever sees cocox.wtf — not youtube. This is
      // what keeps a "gaming" video playable even when YouTube itself is blocked.
      // If UV can't initialize, fall back to the direct nocookie embed.
      try {
        await ensureUvReady();
        if (navToken.current !== token) return;
        nextSrc = encodeUvUrl(embed);
      } catch {
        if (navToken.current !== token) return;
        nextSrc = embed;
      }
    } else {
      nextSrc = toProxied(address);
      if (!nextSrc) return;
    }
    if (nextSrc === selfSrc) {
      refresh();
      return;
    }
    setSelfSrc(nextSrc);
  };

  // Resolve the pasted link to a video id and start playing it as an MP4.
  const playYtMp4 = () => {
    const id = extractYouTubeId(ytMp4Url.trim());
    if (!id) {
      setYtMp4Id(null);
      setYtMp4Error(true);
      return;
    }
    setYtMp4Error(false);
    setYtMp4Id(id);
  };

  // Open Blooket through our own UV engine (same-origin, so we can inject later).
  const openBlooket = async () => {
    const token = ++navToken.current;
    setEngine(UV_ENGINE);
    setAddress("blooket.com");
    armLoad();
    try {
      await ensureUvReady();
      if (navToken.current !== token) return;
      const nextSrc = encodeUvUrl(toTarget("https://www.blooket.com"));
      // setEngine(uv) above makes currentSrc track selfSrc, so the iframe will
      // navigate to Blooket even if selfSrc already held this URL on a prior
      // engine. (Don't call refresh() here — it would use a stale currentSrc.)
      setSelfSrc(nextSrc);
    } catch {
      if (navToken.current !== token) return;
      if (loadTimer.current) window.clearTimeout(loadTimer.current);
      setLoading(false);
      setLoadFailed(true);
    }
  };

  // Inject the Blooket cheat script into the proxied page (Shift+C). Because the
  // UV engine serves the page from our own origin, the iframe document is
  // same-origin and we can append a script that runs in its context.
  const injectBlooket = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc) return;
      const script = doc.createElement("script");
      script.textContent = blooketCheat;
      (doc.body || doc.documentElement).appendChild(script);
    } catch {
      // Cross-origin page or not loaded yet — nothing we can do.
    }
  };

  // Per-device accounts (name + PIN) stored in localStorage. The real "secret"
  // gate is still the Shift+@ keystroke — accounts are just personalization.
  type Account = { name: string; pin: string };
  const loadAccounts = (): Account[] => {
    try {
      const raw = localStorage.getItem("cocox_accounts");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as Account[]) : [];
    } catch {
      return [];
    }
  };
  const saveAccounts = (accounts: Account[]) => {
    localStorage.setItem("cocox_accounts", JSON.stringify(accounts));
  };

  // Greet the user briefly, then open the games panel and reset the login form.
  // Non-owners stay locked out during an owner "updating" broadcast.
  const enterAsUser = (greeting: string) => {
    setWelcomeMsg(greeting);
    setPasswordError(false);
    setCreateError(null);
    window.setTimeout(() => {
      setShowPasswordModal(false);
      setWelcomeMsg(null);
      setPasswordInput("");
      setNewName("");
      setNewPin("");
      setAuthMode("login");
      const lockedOut =
        (updateModeRef.current ||
          shutdownModeRef.current ||
          bypassModeRef.current) &&
        !isOwnerRef.current;
      if (!lockedOut) {
        setShowLauncher(true);
        setIsOpen(true);
      }
    }, 1300);
  };

  const openPasswordModal = () => {
    setPasswordInput("");
    setNewName("");
    setNewPin("");
    setPasswordError(false);
    setCreateError(null);
    setWelcomeMsg(null);
    setAuthMode("login");
    setShowPasswordModal(true);
    setTimeout(() => passwordRef.current?.focus(), 50);
  };

  const submitLogin = () => {
    const pin = passwordInput.trim();
    if (!pin) return;
    // The owner PIN unlocks owner mode (and works on a fresh browser).
    if (pin === "1230") {
      setIsOwner(true);
      localStorage.setItem("cocox_owner", "1");
      setUser("CocoX Owner");
      enterAsUser("Welcome back, CocoX Owner");
      return;
    }
    const account = loadAccounts().find((a) => a.pin === pin);
    if (account) {
      setUser(account.name);
      enterAsUser(`Welcome back, ${account.name}`);
    } else {
      setPasswordError(true);
      setPasswordInput("");
      setTimeout(() => passwordRef.current?.focus(), 50);
    }
  };

  const submitCreate = () => {
    const name = newName.trim();
    const pin = newPin.trim();
    if (!name) {
      setCreateError("Enter a name.");
      return;
    }
    if (!pin) {
      setCreateError("Choose a PIN.");
      return;
    }
    if (pin === "1230") {
      setCreateError("That PIN is reserved. Pick another.");
      return;
    }
    const accounts = loadAccounts();
    if (accounts.some((a) => a.pin === pin)) {
      setCreateError("That PIN is taken. Pick another.");
      return;
    }
    saveAccounts([...accounts, { name, pin }]);
    setUser(name);
    enterAsUser(`Welcome, ${name}!`);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#4a4a4a]">
      {/* Owner-triggered sound played for every visitor on the site at once */}
      <audio ref={audioRef} src={everyoneAudio} preload="auto" />
      <audio ref={shutdownAudioRef} src={shutdownAudio} preload="auto" loop />
      <audio ref={bypassAudioRef} src={bypassAudio} preload="auto" loop />

      {/* Owner-forced video — shown full screen to targeted visitors with no way
          to close it. It loops and reappears after a reload until the owner
          stops the broadcast. Sits above every other layer. */}
      {caughtVideoSrc && (
        <div
          className="fixed inset-0 z-[80] overflow-hidden bg-black"
          data-testid="forced-video-overlay"
        >
          <BouncingVideoWindow
            src={caughtVideoSrc}
            caption={videoCaption}
            videoRef={forcedVideoRef}
          />
        </div>
      )}
      {/* Live announcement banner — broadcast by the owner, shown to everyone */}
      {announcement && announcement.trim() && (
        <div
          className="fixed top-0 left-0 right-0 z-40 flex items-center justify-center gap-2 bg-[#f97316] px-4 py-2 text-center text-sm font-semibold text-white shadow-lg"
          data-testid="announcement-banner"
        >
          <span className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-white" />
          <span className="truncate">{announcement}</span>
        </div>
      )}

      {/* "Updating" lockout screen — shown to everyone except the owner */}
      {updateMode && !isOwner && (
        <div
          className="fixed inset-0 z-[45] flex flex-col items-center justify-center gap-4 bg-[#0f1117] px-6 text-center"
          data-testid="update-overlay"
        >
          <RotateCw className="h-10 w-10 animate-spin text-[#f97316]" />
          <h1 className="text-2xl font-extrabold text-white">
            We are Updating Right Now
          </h1>
          <p className="text-base text-[#9aa0aa]">Come Back Later</p>
        </div>
      )}

      {/* Owner "Shutdown" lockout — shown to everyone except the owner, with a
          looping background track that plays on the first user gesture. */}
      {shutdownActive && (
        <div
          className="fixed inset-0 z-[50] flex flex-col items-center justify-center gap-5 bg-[#070810] px-6 text-center"
          data-testid="shutdown-overlay"
        >
          <Power className="h-14 w-14 text-[#f97316]" />
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            ShutDown
          </h1>
          <p className="text-lg text-[#9aa0aa]">Hope you Had Fun!</p>
        </div>
      )}

      {/* Owner "Bypassing Blocker" prank — fake error + scrolling fake code,
          shown to everyone except the owner, with a looping background track. */}
      {bypassActive && (
        <div
          className="fixed inset-0 z-[55] flex flex-col bg-[#05060a]"
          data-testid="bypass-blocker-overlay"
        >
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <AlertTriangle className="h-16 w-16 animate-pulse text-red-500" />
            <h1 className="text-3xl font-extrabold tracking-tight text-red-500 sm:text-5xl">
              Error Detected
            </h1>
            <p className="text-xl font-semibold text-white sm:text-2xl">
              Blocker Bypassing
            </p>
          </div>
          <div
            ref={bypassLogRef}
            className="h-1/3 overflow-hidden border-t border-green-500/30 bg-black/85 px-4 py-3 font-mono text-[11px] leading-relaxed text-green-400 sm:text-xs"
          >
            {bypassLines.map((line, i) => (
              <div key={i} className="whitespace-pre-wrap">
                {line}
              </div>
            ))}
            <span className="ml-0.5 inline-block h-3 w-2 animate-pulse bg-green-400 align-middle" />
          </div>
        </div>
      )}


      {/* GoGuardian detection warning */}
      <AnimatePresence>
        {showGoGuardian && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 px-4"
            data-testid="goguardian-overlay"
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="gg-title"
              initial={{ scale: 0.9, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 12, opacity: 0 }}
              transition={{ type: "spring", damping: 22, stiffness: 260 }}
              className="w-full max-w-sm overflow-hidden rounded-2xl border border-red-500/40 bg-[#1a1d24] shadow-2xl"
              data-testid="goguardian-modal"
            >
              <div className="flex flex-col items-center gap-3 p-6 text-center">
                <motion.div
                  animate={{ scale: [1, 1.12, 1] }}
                  transition={{ repeat: Infinity, duration: 1.6 }}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15"
                >
                  <AlertTriangle className="h-7 w-7 text-red-400" />
                </motion.div>
                <h2
                  id="gg-title"
                  className="text-lg font-extrabold text-white"
                >
                  GoGuardian Is On
                </h2>
                <p className="text-sm text-[#c7ccd4]">
                  Are You Sure You Are Going To Stay Here?
                </p>
                <div className="mt-2 flex w-full gap-2">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      window.location.href = "https://classroom.google.com";
                    }}
                    className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-600"
                    data-testid="btn-gg-leave"
                  >
                    Leave Now
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setShowGoGuardian(false)}
                    className="flex-1 rounded-xl border border-[#3a3d44] px-4 py-2.5 text-sm font-semibold text-[#e5e7eb] transition-colors hover:bg-[#0f1117]"
                    data-testid="btn-gg-stay"
                  >
                    Stay
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VPN location picker */}
      <AnimatePresence>
        {showVpn && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 px-4"
            onClick={() => setShowVpn(false)}
            data-testid="vpn-overlay"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="vpn-title"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#2a2d34] bg-[#1a1d24] shadow-2xl"
              data-testid="vpn-modal"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#2a2d34] p-5">
                <h2
                  id="vpn-title"
                  className="flex items-center gap-2 text-lg font-extrabold text-white"
                >
                  <Globe className="h-5 w-5 text-[#f97316]" />
                  CocoX VPN
                </h2>
                <button
                  onClick={() => setShowVpn(false)}
                  className="rounded-lg p-1 text-[#9aa0aa] transition-colors hover:bg-[#0f1117] hover:text-white"
                  data-testid="btn-vpn-close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Status */}
              <div className="border-b border-[#2a2d34] p-5">
                {vpnConnecting ? (
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 animate-ping rounded-full bg-yellow-400" />
                    <span className="text-sm font-semibold text-yellow-400">
                      Connecting…
                    </span>
                  </div>
                ) : vpnCountry ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl leading-none">
                        {vpnCountry.flag}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-bold text-green-400">
                          <span className="h-2 w-2 rounded-full bg-green-400" />
                          Connected
                        </div>
                        <div className="text-xs text-[#9aa0aa]">
                          {vpnCountry.name}
                        </div>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={disconnectVpn}
                      className="rounded-lg border border-[#3a3d44] px-3 py-1.5 text-xs font-semibold text-[#e5e7eb] transition-colors hover:bg-[#0f1117]"
                      data-testid="btn-vpn-disconnect"
                    >
                      Disconnect
                    </motion.button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-[#6b7280]" />
                    <span className="text-sm text-[#9aa0aa]">
                      Not connected — pick a location below
                    </span>
                  </div>
                )}
              </div>

              {/* Country list */}
              <div className="flex-1 overflow-y-auto p-2">
                {VPN_COUNTRIES.map((c, i) => {
                  const active = vpnCountry?.code === c.code;
                  const connectingThis = vpnConnecting === c.code;
                  return (
                    <motion.button
                      key={c.code}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.035, duration: 0.2 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => connectVpn(c)}
                      disabled={!!vpnConnecting}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors disabled:opacity-60 ${
                        active ? "bg-[#f97316]/15" : "hover:bg-[#0f1117]"
                      }`}
                      data-testid={`vpn-country-${c.code}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="text-2xl leading-none">{c.flag}</span>
                        <span className="text-sm font-medium text-white">
                          {c.name}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {connectingThis ? (
                          <span className="text-xs text-yellow-400">
                            Connecting…
                          </span>
                        ) : active ? (
                          <Check className="h-4 w-4 text-green-400" />
                        ) : (
                          <span className="text-xs text-[#9aa0aa]">
                            {c.ping} ms
                          </span>
                        )}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Disclaimer */}
              <div className="border-t border-[#2a2d34] px-5 py-3">
                <p className="text-[11px] leading-snug text-[#6b7280]">
                  Location is a display region only — your connection still uses
                  the current proxy and your real IP is unchanged.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Disguise View */}
      <div
        className="relative flex min-h-screen flex-col items-center justify-center"
        data-testid="disguise-page"
      >
        <img
          src={blockedImage}
          alt="Restricted"
          className="absolute inset-0 h-full w-full object-cover"
          data-testid="disguise-image"
        />
      </div>

      {/* Secret video — toggled with Shift+. */}
      <AnimatePresence>
        {showVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black"
            onClick={() => setShowVideo(false)}
            data-testid="video-overlay"
          >
            <video
              ref={videoRef}
              src={unblockVideo}
              className="max-h-full max-w-full"
              autoPlay
              playsInline
              onEnded={() => setShowVideo(false)}
              data-testid="secret-video"
            />
            <p
              className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 px-6 text-center text-2xl font-bold text-orange-500 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl"
              data-testid="video-caption"
            >
              imagine trying to go in the website melvin
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bypass video — toggled with Shift+? */}
      <AnimatePresence>
        {showBypass && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black"
            onClick={() => setShowBypass(false)}
            data-testid="bypass-overlay"
          >
            <video
              ref={bypassVideoRef}
              src={bypassVideo}
              className="max-h-full max-w-full"
              autoPlay
              playsInline
              onEnded={() => setShowBypass(false)}
              data-testid="bypass-video"
            />
            <p
              className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 px-6 text-center text-2xl font-bold text-orange-500 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl"
              data-testid="bypass-caption"
            >
              Melvin btw Your not getting the website Bypass By Justin
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Melvin video — toggled with Shift+< */}
      <AnimatePresence>
        {showMelvinVid && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black"
            onClick={() => setShowMelvinVid(false)}
            data-testid="melvin-overlay"
          >
            <video
              ref={melvinVideoRef}
              src={melvinVideo}
              className="max-h-full max-w-full"
              autoPlay
              playsInline
              onEnded={() => setShowMelvinVid(false)}
              data-testid="melvin-video"
            />
            <p
              className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 px-6 text-center text-2xl font-bold text-orange-500 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl"
              data-testid="melvin-caption"
            >
              Melvin this is you
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hotdam video — toggled with Shift+a */}
      <AnimatePresence>
        {showHotdam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black"
            onClick={() => setShowHotdam(false)}
            data-testid="hotdam-overlay"
          >
            <video
              ref={hotdamVideoRef}
              src={hotdamVideo}
              className="max-h-full max-w-full"
              autoPlay
              playsInline
              onEnded={() => setShowHotdam(false)}
              data-testid="hotdam-video"
            />
            <p
              className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 px-6 text-center text-2xl font-bold text-orange-500 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl"
              data-testid="hotdam-caption"
            >
              Hot Dam
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reallygng video — toggled with Shift+q */}
      <AnimatePresence>
        {showReallygng && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black"
            onClick={() => setShowReallygng(false)}
            data-testid="reallygng-overlay"
          >
            <video
              ref={reallygngVideoRef}
              src={reallygngVideo}
              className="max-h-full max-w-full"
              autoPlay
              playsInline
              onEnded={() => setShowReallygng(false)}
              data-testid="reallygng-video"
            />
            <p
              className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 px-6 text-center text-2xl font-bold text-orange-500 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl"
              data-testid="reallygng-caption"
            >
              really gng
            </p>
          </motion.div>
        )}
      </AnimatePresence>


      {/* Password Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
            data-testid="password-modal"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="w-full max-w-xs rounded-2xl bg-[#1a1d24] border border-[#2a2d34] p-6 flex flex-col gap-4 shadow-2xl"
            >
              {welcomeMsg ? (
                <p
                  className="py-4 text-center text-base font-bold text-[#f97316]"
                  data-testid="welcome-message"
                >
                  {welcomeMsg}
                </p>
              ) : authMode === "login" ? (
                <>
                  <p className="text-center text-sm font-semibold text-[#f97316]">
                    Log In
                  </p>
                  <input
                    ref={passwordRef}
                    type="password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setPasswordError(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitLogin();
                    }}
                    placeholder="Your PIN"
                    className="rounded-lg border border-[#2a2d34] bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-[#555] outline-none focus:border-[#f97316] transition-colors"
                    data-testid="password-input"
                    autoComplete="off"
                  />
                  {passwordError && (
                    <p
                      className="text-center text-xs text-red-400"
                      data-testid="password-error"
                    >
                      No account with that PIN.
                    </p>
                  )}
                  <button
                    onClick={submitLogin}
                    className="rounded-lg bg-[#f97316] py-3 text-sm font-semibold text-white hover:bg-[#ea580c] active:scale-95 transition-all"
                    data-testid="btn-submit-password"
                  >
                    Log In
                  </button>
                  <button
                    onClick={() => {
                      setAuthMode("create");
                      setPasswordError(false);
                      setCreateError(null);
                      setTimeout(() => nameRef.current?.focus(), 50);
                    }}
                    className="rounded-lg border border-[#2a2d34] py-2.5 text-xs font-semibold text-[#9aa0aa] hover:bg-[#0f1117] active:scale-95 transition-all"
                    data-testid="btn-create-account"
                  >
                    Create Account
                  </button>
                </>
              ) : (
                <>
                  <p className="text-center text-sm font-semibold text-[#f97316]">
                    Create Account
                  </p>
                  <input
                    ref={nameRef}
                    type="text"
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      setCreateError(null);
                    }}
                    placeholder="Your name"
                    className="rounded-lg border border-[#2a2d34] bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-[#555] outline-none focus:border-[#f97316] transition-colors"
                    data-testid="input-new-name"
                    autoComplete="off"
                  />
                  <input
                    type="password"
                    value={newPin}
                    onChange={(e) => {
                      setNewPin(e.target.value);
                      setCreateError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitCreate();
                    }}
                    placeholder="Choose a PIN"
                    className="rounded-lg border border-[#2a2d34] bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-[#555] outline-none focus:border-[#f97316] transition-colors"
                    data-testid="input-new-pin"
                    autoComplete="off"
                  />
                  {createError && (
                    <p
                      className="text-center text-xs text-red-400"
                      data-testid="create-error"
                    >
                      {createError}
                    </p>
                  )}
                  <button
                    onClick={submitCreate}
                    className="rounded-lg bg-[#f97316] py-3 text-sm font-semibold text-white hover:bg-[#ea580c] active:scale-95 transition-all"
                    data-testid="btn-submit-create"
                  >
                    Create &amp; Enter
                  </button>
                  <button
                    onClick={() => {
                      setAuthMode("login");
                      setCreateError(null);
                      setTimeout(() => passwordRef.current?.focus(), 50);
                    }}
                    className="rounded-lg border border-[#2a2d34] py-2.5 text-xs font-semibold text-[#9aa0aa] hover:bg-[#0f1117] active:scale-95 transition-all"
                    data-testid="btn-back-to-login"
                  >
                    Back to Log In
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation before entering (Shift+:) */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowConfirm(false);
            }}
            data-testid="confirm-modal"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="w-full max-w-sm rounded-2xl bg-[#1a1d24] border border-[#2a2d34] p-6 flex flex-col gap-4 shadow-2xl text-center"
            >
              <p className="text-base font-semibold text-white">
                Are you sure you want to continue?
              </p>
              <p className="text-sm text-[#9aa0aa]" data-testid="confirm-message">
                We are not responsible if you get in trouble.
              </p>
              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => {
                    setShowConfirm(false);
                    setShowLagNotice(true);
                  }}
                  className="flex-1 rounded-lg bg-[#f97316] py-3 text-sm font-semibold text-white hover:bg-[#ea580c] active:scale-95 transition-all"
                  data-testid="btn-confirm-yes"
                >
                  Yes
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 rounded-lg border border-[#2a2d34] bg-[#0f1117] py-3 text-sm font-semibold text-[#cccccc] hover:bg-[#15181f] active:scale-95 transition-all"
                  data-testid="btn-confirm-no"
                >
                  No
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lag notice after confirming */}
      <AnimatePresence>
        {showLagNotice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowLagNotice(false);
            }}
            data-testid="lag-modal"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="w-full max-w-sm rounded-2xl bg-[#1a1d24] border border-[#2a2d34] p-6 flex flex-col gap-4 shadow-2xl text-center"
            >
              <p className="text-sm text-[#9aa0aa]" data-testid="lag-message">
                Websites will lag sometimes.
              </p>
              <button
                onClick={() => {
                  setShowLagNotice(false);
                  setShowMelvin(true);
                }}
                className="rounded-lg bg-[#f97316] py-3 text-sm font-semibold text-white hover:bg-[#ea580c] active:scale-95 transition-all"
                data-testid="btn-lag-ok"
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Melvin notice */}
      <AnimatePresence>
        {showMelvin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowMelvin(false);
            }}
            data-testid="melvin-modal"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="w-full max-w-sm rounded-2xl bg-[#1a1d24] border border-[#2a2d34] p-6 flex flex-col gap-4 shadow-2xl text-center"
            >
              <p className="text-sm text-[#9aa0aa]" data-testid="melvin-message">
                Melvin
                <br />
                Does not believe me
              </p>
              <button
                onClick={() => {
                  setShowMelvin(false);
                  if ((updateMode || shutdownMode || bypassMode) && !isOwner) {
                    openPasswordModal();
                  } else {
                    setShowLauncher(true);
                    setIsOpen(true);
                  }
                }}
                className="rounded-lg bg-[#f97316] py-3 text-sm font-semibold text-white hover:bg-[#ea580c] active:scale-95 transition-all"
                data-testid="btn-melvin-ok"
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Owner video caster — pick a clip + target, showcase it, then Show/Cancel */}
      <AnimatePresence>
        {showCaster && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCaster(false);
            }}
            data-testid="caster-modal"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-[#2a2d34] bg-[#1a1d24] p-5 shadow-2xl"
            >
              <p className="text-center text-sm font-bold text-[#f97316]">
                Play a Video on Users
              </p>

              {/* Showcase preview of the selected clip */}
              <div className="overflow-hidden rounded-xl border border-[#2a2d34] bg-black">
                <video
                  ref={castPreviewRef}
                  key={castVideoId}
                  src={broadcastVideoSrc(castVideoId) ?? undefined}
                  className="h-44 w-full object-contain"
                  autoPlay
                  loop
                  muted
                  playsInline
                  data-testid="caster-preview"
                />
              </div>

              {/* Pick which clip */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#9aa0aa]">
                  Video
                </p>
                <div className="flex flex-wrap gap-2">
                  {BROADCAST_VIDEOS.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setCastVideoId(v.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                        castVideoId === v.id
                          ? "bg-[#f97316] text-white"
                          : "border border-[#2a2d34] text-[#cccccc] hover:bg-[#0f1117]"
                      }`}
                      data-testid={`caster-video-${v.id}`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption shown over the video */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#9aa0aa]">
                  Message on screen
                </p>
                <input
                  type="text"
                  value={castCaption}
                  onChange={(e) => setCastCaption(e.target.value)}
                  placeholder="You are an idiot"
                  className="w-full rounded-lg border border-[#2a2d34] bg-[#0f1117] px-3 py-2 text-sm text-white placeholder-[#666] outline-none focus:border-[#f97316]"
                  data-testid="caster-caption"
                />
              </div>

              {/* Pick who sees it */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#9aa0aa]">
                  Send to
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCastTarget("everyone")}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                      castTarget === "everyone"
                        ? "bg-[#f97316] text-white"
                        : "border border-[#2a2d34] text-[#cccccc] hover:bg-[#0f1117]"
                    }`}
                    data-testid="caster-target-everyone"
                  >
                    Everyone
                  </button>
                  {knownUsers
                    .filter((u) => u !== "CocoX Owner")
                    .map((u) => (
                      <button
                        key={u}
                        onClick={() => setCastTarget(u)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                          castTarget === u
                            ? "bg-[#f97316] text-white"
                            : "border border-[#2a2d34] text-[#cccccc] hover:bg-[#0f1117]"
                        }`}
                        data-testid={`caster-target-${u}`}
                      >
                        {u}
                      </button>
                    ))}
                </div>
                {knownUsers.filter((u) => u !== "CocoX Owner").length === 0 && (
                  <p className="mt-1.5 text-[11px] text-[#666]">
                    No other signed-in users yet — only "Everyone" is available.
                  </p>
                )}
              </div>

              {/* Show / Cancel */}
              <div className="mt-1 flex gap-3">
                <button
                  onClick={() => {
                    void pushSiteState({
                      videoActive: true,
                      videoSrc: castVideoId,
                      videoTarget: castTarget,
                      videoCaption: castCaption.trim() || null,
                    });
                    setShowCaster(false);
                  }}
                  disabled={ownerBusy}
                  className="flex-1 rounded-lg bg-[#f97316] py-3 text-sm font-semibold text-white hover:bg-[#ea580c] active:scale-95 transition-all disabled:opacity-50"
                  data-testid="btn-caster-show"
                >
                  Show
                </button>
                <button
                  onClick={() => setShowCaster(false)}
                  className="flex-1 rounded-lg border border-[#2a2d34] bg-[#0f1117] py-3 text-sm font-semibold text-[#cccccc] hover:bg-[#15181f] active:scale-95 transition-all"
                  data-testid="btn-caster-cancel"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%", transition: { duration: 0 } }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 flex flex-col bg-background dark text-foreground"
            data-testid="hidden-panel"
          >
            {/* Top bar */}
            <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 shrink-0">
              <span className="text-base font-extrabold text-primary mr-1 shrink-0">CocoX</span>

              <button
                onClick={() => setShowLauncher(true)}
                className={`p-1.5 rounded-lg transition-colors ${
                  showLauncher
                    ? "bg-primary/20 text-primary"
                    : "hover:bg-accent"
                }`}
                data-testid="btn-menu"
                title="Open menu"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>

              <button
                onClick={refresh}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                data-testid="btn-refresh"
                title="Reload"
              >
                <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>

              <select
                value={engine.id}
                onChange={(e) => changeEngine(e.target.value)}
                className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                title="Switch proxy engine if one is blocked"
                data-testid="select-engine"
              >
                {ENGINES.map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.label}
                  </option>
                ))}
                {engine.kind === "uv" && (
                  <option value="uv">{UV_ENGINE.label}</option>
                )}
              </select>

              {isBrowserEngine(engine) ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitAddress();
                  }}
                  className="flex-1 flex items-center gap-1 min-w-0"
                >
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={
                      engine.kind === "youtube"
                        ? "Search YouTube or paste a video link"
                        : "Search or enter a website"
                    }
                    className="flex-1 min-w-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder-muted-foreground outline-none focus:border-primary"
                    data-testid="input-address"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all shrink-0"
                    data-testid="btn-go"
                  >
                    Go
                  </button>
                </form>
              ) : (
                <div className="flex-1" />
              )}

              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setShowVpn(true)}
                className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors shrink-0"
                data-testid="btn-vpn"
                title="VPN location"
              >
                {vpnCountry ? (
                  <>
                    <span className="text-sm leading-none">{vpnCountry.flag}</span>
                    <span className="hidden sm:inline">{vpnCountry.code}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  </>
                ) : (
                  <>
                    <Globe className="h-3.5 w-3.5" />
                    VPN
                  </>
                )}
              </motion.button>

              <button
                onClick={() => void openBlooket()}
                className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 active:scale-95 transition-all shrink-0"
                data-testid="btn-blooket"
                title="Open Blooket"
              >
                Blooket
              </button>

              <button
                onClick={() => setShowYtMp4(true)}
                className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all shrink-0"
                data-testid="btn-yt-mp4"
                title="Paste a YouTube link and play it as an MP4"
              >
                <Play className="h-3.5 w-3.5" />
                YT MP4
              </button>

              {/* Creator badge */}
              <div className="flex items-center gap-2 ml-1 shrink-0">
                <img
                  src={catImage}
                  alt="cocox.wtf"
                  className="h-7 w-7 rounded-full object-cover border border-primary"
                  data-testid="creator-image"
                />
                <span className="text-xs text-muted-foreground hidden sm:block">
                  <span className="font-medium text-foreground">cocox.wtf</span>
                </span>
              </div>

              {/* Close */}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors ml-1 shrink-0"
                data-testid="btn-close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Owner control bar */}
            {isOwner && (
              <div
                className="flex flex-wrap items-center gap-2 border-b border-border bg-card/60 px-3 py-2 shrink-0"
                data-testid="owner-bar"
              >
                <span className="flex items-center gap-1 text-xs font-bold text-yellow-400 shrink-0">
                  <Crown className="h-4 w-4" /> Owner
                </span>
                <span className="text-xs text-muted-foreground shrink-0">
                  Welcome, Owner
                </span>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void pushSiteState({ announcement: ownerMsg });
                  }}
                  className="flex flex-1 items-center gap-1 min-w-0"
                >
                  <input
                    value={ownerMsg}
                    onChange={(e) => setOwnerMsg(e.target.value)}
                    placeholder="Broadcast a message to everyone…"
                    className="flex-1 min-w-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder-muted-foreground outline-none focus:border-primary"
                    data-testid="input-broadcast"
                    autoComplete="off"
                  />
                  <button
                    type="submit"
                    disabled={ownerBusy}
                    className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all shrink-0 disabled:opacity-50"
                    data-testid="btn-broadcast"
                  >
                    Send
                  </button>
                </form>
                <button
                  onClick={() => {
                    setOwnerMsg("");
                    void pushSiteState({ announcement: null });
                  }}
                  disabled={ownerBusy}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent active:scale-95 transition-all shrink-0 disabled:opacity-50"
                  data-testid="btn-clear-broadcast"
                >
                  Clear
                </button>
                <button
                  onClick={() => void pushSiteState({ updateMode: !updateMode })}
                  disabled={ownerBusy}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold active:scale-95 transition-all shrink-0 disabled:opacity-50 ${
                    updateMode
                      ? "bg-red-500 text-white hover:bg-red-600"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                  data-testid="btn-update-toggle"
                >
                  {updateMode ? "Stop Updating" : "Update"}
                </button>
                <button
                  onClick={() =>
                    void pushSiteState({ shutdownMode: !shutdownMode })
                  }
                  disabled={ownerBusy}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold active:scale-95 transition-all shrink-0 disabled:opacity-50 ${
                    shutdownMode
                      ? "bg-red-500 text-white hover:bg-red-600"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                  data-testid="btn-shutdown-toggle"
                >
                  {shutdownMode ? "Stop Shutdown" : "Shutdown"}
                </button>
                <button
                  onClick={() =>
                    void pushSiteState({ bypassMode: !bypassMode })
                  }
                  disabled={ownerBusy}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold active:scale-95 transition-all shrink-0 disabled:opacity-50 ${
                    bypassMode
                      ? "bg-red-500 text-white hover:bg-red-600"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                  data-testid="btn-bypass-toggle"
                >
                  {bypassMode ? "Stop Bypassing Blocker" : "Bypassing Blocker"}
                </button>
                <button
                  onClick={() =>
                    void pushSiteState({ audioToken: String(Date.now()) })
                  }
                  disabled={ownerBusy}
                  className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 active:scale-95 transition-all shrink-0 disabled:opacity-50"
                  data-testid="btn-play-audio"
                >
                  Play Audio for Everyone
                </button>
                <button
                  onClick={() =>
                    void pushSiteState({ audioStopToken: String(Date.now()) })
                  }
                  disabled={ownerBusy}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent active:scale-95 transition-all shrink-0 disabled:opacity-50"
                  data-testid="btn-cancel-audio"
                >
                  Cancel Audio
                </button>
                <button
                  onClick={() => {
                    setCastVideoId(BROADCAST_VIDEOS[0].id);
                    setCastTarget("everyone");
                    setShowCaster(true);
                  }}
                  disabled={ownerBusy}
                  className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 active:scale-95 transition-all shrink-0 disabled:opacity-50"
                  data-testid="btn-cast-video"
                >
                  Play Video on Users
                </button>
                {videoActive && (
                  <button
                    onClick={() => void pushSiteState({ videoActive: false })}
                    disabled={ownerBusy}
                    className="rounded-full bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 active:scale-95 transition-all shrink-0 disabled:opacity-50"
                    data-testid="btn-stop-video"
                  >
                    Stop Video
                  </button>
                )}
              </div>
            )}

            {/* Embedded kiwi proxy browser */}
            <div className="flex-1 overflow-hidden relative">
              <AnimatePresence>
              {showLauncher && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className="absolute inset-0 z-20 overflow-y-auto bg-background"
                  data-testid="launcher"
                >
                  <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center px-5 py-8">
                    <motion.div
                      className="mb-6 flex flex-col items-center text-center"
                      initial={{ opacity: 0, y: -12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05, type: "spring", damping: 18, stiffness: 220 }}
                    >
                      <div
                        className="mb-3 flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1"
                        data-testid="launcher-status"
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
                        </span>
                        <span className="text-xs font-semibold text-green-400">
                          {APP_VERSION} · All systems operational
                        </span>
                      </div>
                      <h1 className="text-3xl font-extrabold text-foreground">
                        Welcome to{" "}
                        <motion.span
                          className="text-primary inline-block"
                          animate={{ scale: [1, 1.08, 1] }}
                          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                        >
                          CocoX
                        </motion.span>
                      </h1>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Pick a tool to get started.
                      </p>
                    </motion.div>
                    <motion.div
                      className="grid grid-cols-2 gap-3 sm:grid-cols-3"
                      initial="hidden"
                      animate="show"
                      variants={{
                        hidden: {},
                        show: {
                          transition: { staggerChildren: 0.07, delayChildren: 0.12 },
                        },
                      }}
                    >
                      {[
                        {
                          key: "kiwi",
                          label: "Kiwi",
                          desc: "Kiwi browser unblocker",
                          icon: Compass,
                          primary: true,
                          onClick: () => {
                            changeEngine("kiwi");
                            setShowLauncher(false);
                          },
                        },
                        {
                          key: "yt-mp4",
                          label: "YT MP4",
                          desc: "Play YouTube as MP4",
                          icon: Play,
                          primary: true,
                          onClick: () => {
                            setShowLauncher(false);
                            setShowYtMp4(true);
                          },
                        },
                        {
                          key: "self",
                          label: "CocoX Lite",
                          desc: "Built-in web browser",
                          icon: Globe,
                          onClick: () => {
                            changeEngine("self");
                            setShowLauncher(false);
                          },
                        },
                        {
                          key: "blooket",
                          label: "Blooket",
                          desc: "Open with cheats",
                          icon: Gamepad2,
                          onClick: () => {
                            setShowLauncher(false);
                            void openBlooket();
                          },
                        },
                        {
                          key: "vpn",
                          label: "VPN",
                          desc: "Pick a location",
                          icon: Globe,
                          // VPN is a settings modal layered on top, not a
                          // destination — keep the launcher behind it so closing
                          // the picker returns here instead of a blank engine.
                          onClick: () => setShowVpn(true),
                        },
                      ].map((tool) => (
                        <motion.button
                          key={tool.key}
                          variants={{
                            hidden: { opacity: 0, y: 24, scale: 0.9 },
                            show: {
                              opacity: 1,
                              y: 0,
                              scale: 1,
                              transition: { type: "spring", damping: 16, stiffness: 240 },
                            },
                          }}
                          whileHover={{ scale: 1.05, y: -4 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={tool.onClick}
                          className={`group flex flex-col items-center gap-2 rounded-2xl border p-5 text-center transition-colors ${
                            tool.primary
                              ? "border-primary bg-primary/10 hover:bg-primary/20"
                              : "border-border bg-card hover:bg-accent"
                          }`}
                          data-testid={`launch-${tool.key}`}
                        >
                          <motion.span
                            whileHover={{ rotate: [0, -8, 8, -4, 0], scale: 1.12 }}
                            transition={{ duration: 0.5 }}
                            className={`flex h-12 w-12 items-center justify-center rounded-full ${
                              tool.primary
                                ? "bg-primary text-primary-foreground"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            <tool.icon className="h-6 w-6" />
                          </motion.span>
                          <span className="text-sm font-bold text-foreground">
                            {tool.label}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {tool.desc}
                          </span>
                        </motion.button>
                      ))}
                    </motion.div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
              <iframe
                ref={iframeRef}
                src={currentSrc}
                className="h-full w-full border-0"
                onLoad={handleLoaded}
                onError={() => {
                  if (loadTimer.current) window.clearTimeout(loadTimer.current);
                  setLoading(false);
                  setLoadFailed(true);
                }}
                data-testid="browser-iframe"
                title="browser"
                allow="fullscreen; autoplay; clipboard-write; gamepad"
                allowFullScreen
              />
              {showStartHint && !loading && !loadFailed && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background px-6 text-center">
                  <span className="text-2xl font-extrabold text-primary">
                    {engine.kind === "youtube" ? "YouTube" : "CocoX"}
                  </span>
                  <p className="text-sm text-muted-foreground max-w-xs" data-testid="start-hint">
                    {engine.kind === "youtube"
                      ? "Search YouTube or paste a video link above and press Enter. Videos play cookie-free and load through this site's address, so they stay unblocked."
                      : "Type a website or search above and press Enter. Everything loads through this site's own address."}
                  </p>
                </div>
              )}
              {loading && !loadFailed && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background">
                  <RotateCw className="h-8 w-8 animate-spin text-primary" />
                </div>
              )}
              {loadFailed && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background px-6 text-center">
                  <p className="text-sm text-muted-foreground" data-testid="load-error">
                    The browser couldn't load. The site may be blocked on this network.
                  </p>
                  <button
                    onClick={refresh}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all"
                    data-testid="btn-retry"
                  >
                    Try again
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* YouTube → MP4 player: pasted link streams as a same-origin MP4 so it
          plays even where YouTube and service-worker proxies are blocked. */}
      <AnimatePresence>
        {showYtMp4 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col bg-background dark text-foreground"
            data-testid="yt-mp4-overlay"
          >
            <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 shrink-0">
              <span className="text-base font-extrabold text-primary mr-1 shrink-0">
                YouTube <span className="text-muted-foreground">→</span> MP4
              </span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  playYtMp4();
                }}
                className="flex-1 flex items-center gap-1 min-w-0"
              >
                <input
                  value={ytMp4Url}
                  onChange={(e) => {
                    setYtMp4Url(e.target.value);
                    setYtMp4Error(false);
                  }}
                  placeholder="Paste a YouTube video link"
                  className="flex-1 min-w-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder-muted-foreground outline-none focus:border-primary"
                  data-testid="input-yt-mp4"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 active:scale-95 transition-all shrink-0"
                  data-testid="btn-yt-mp4-play"
                >
                  <Play className="h-3.5 w-3.5" />
                  Play
                </button>
              </form>
              <button
                onClick={() => setShowYtMp4(false)}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors shrink-0"
                data-testid="btn-yt-mp4-close"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden relative flex items-center justify-center bg-black">
              {ytMp4Id ? (
                <video
                  key={ytMp4Id}
                  src={`/api/youtube/stream?v=${ytMp4Id}`}
                  className="h-full w-full"
                  controls
                  autoPlay
                  playsInline
                  data-testid="yt-mp4-video"
                  onError={() => setYtMp4Error(true)}
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 px-6 text-center">
                  <span className="text-2xl font-extrabold text-primary">
                    YouTube <span className="text-muted-foreground">→</span> MP4
                  </span>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Paste any YouTube video link above and press Play. The video
                    streams straight through this site as an MP4, so it keeps
                    playing even when YouTube is blocked on your network.
                  </p>
                </div>
              )}
              {ytMp4Error && (
                <div
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white"
                  data-testid="yt-mp4-error"
                >
                  {ytMp4Id
                    ? "Couldn't load this video. YouTube may be blocking it — try another."
                    : "That doesn't look like a YouTube link."}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
