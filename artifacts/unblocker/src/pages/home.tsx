import { useState, useEffect, useRef } from "react";
import { RotateCw, X, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import catImage from "@assets/OIP_1780362088576.png";
import blockedImage from "@assets/60f1c72b3ee90b01ad321242_Blocked_Websites_Blog__1780363646921.png";
import bgMusic from "@assets/ytmp3free.cc_mild-high-club-homage-instrumental-slowed-brhomyz_1780366743576.mp3";

// Selectable proxy "engines". Hosted proxies get blocked or go down often, so
// the panel lets the user switch between several. If one is blocked on the
// school network, they can try the next. kahoot.cc/kiwi deep-links past its PIN
// gate (PIN 0000) straight onto the browser.
type Engine = { id: string; label: string; url: string };
const ENGINES: Engine[] = [
  { id: "kiwi", label: "CocoX", url: "https://kahoot.cc/kiwi.html" },
  { id: "croxy", label: "Croxy", url: "https://www.croxyproxy.com" },
  { id: "invisi", label: "Invisi", url: "https://invisiproxy.com" },
  { id: "uv", label: "UV", url: "https://ultravioletproxy.com" },
];

export default function Home() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const loadTimer = useRef<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showLagNotice, setShowLagNotice] = useState(false);
  const [showMelvin, setShowMelvin] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(false);
  const [engine, setEngine] = useState<Engine>(ENGINES[0]);
  const unlockedRef = useRef(false);
  const isOpenRef = useRef(false);
  isOpenRef.current = isOpen;

  // Cosmetic path scramble: rewrite the path after the domain to a random
  // string on load (e.g. /yhedfgbuyhu3) so the URL looks different each visit.
  // NOTE: browsers forbid JS from changing the domain itself (the .wtf part) —
  // only the path/query/hash can be touched. Uses replaceState so it doesn't
  // trigger a navigation or reload.
  useEffect(() => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    const len = 9 + Math.floor(Math.random() * 6); // 9–14 chars
    let slug = "";
    for (let i = 0; i < len; i++) {
      slug += chars[Math.floor(Math.random() * chars.length)];
    }
    try {
      window.history.replaceState(null, "", `/${slug}`);
    } catch {
      /* no-op */
    }
  }, []);

  // Turn the (already-playing-but-muted) track audible. Idempotent.
  const unlockAudio = () => {
    if (unlockedRef.current) return;
    const audio = audioRef.current;
    if (!audio) return;
    unlockedRef.current = true;
    audio.muted = false;
    setMuted(false);
    audio.play().catch(() => undefined);
  };

  // Background music. Browsers block *audible* autoplay until the user
  // interacts, but muted autoplay is allowed — so the track starts immediately
  // (silent) and we unmute on the first gesture anywhere on the page. We
  // explicitly ignore gestures on the music button so it can manage itself
  // (otherwise one click would both unmute via this listener and toggle off
  // via the button, requiring a second click to actually hear it).
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.4;
    audio.muted = true;
    audio.play().catch(() => undefined);

    const onGesture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-testid="btn-toggle-music"]')) return;
      unlockAudio();
    };
    document.addEventListener("pointerdown", onGesture);
    document.addEventListener("keydown", onGesture);
    document.addEventListener("touchstart", onGesture);
    return () => {
      document.removeEventListener("pointerdown", onGesture);
      document.removeEventListener("keydown", onGesture);
      document.removeEventListener("touchstart", onGesture);
    };
  }, []);

  const toggleMute = () => {
    // First press just turns the music on (no audible playback yet).
    if (!unlockedRef.current) {
      unlockAudio();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    const next = !audio.muted;
    audio.muted = next;
    setMuted(next);
    if (!next && audio.paused) audio.play().catch(() => undefined);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ">" && e.shiftKey) {
        // Toggle: if already open, close directly; otherwise ask to confirm first.
        if (isOpenRef.current) {
          setIsOpen(false);
        } else {
          setShowConfirm(true);
        }
      } else if (e.key === "Escape") {
        setShowConfirm(false);
        setShowLagNotice(false);
        setShowMelvin(false);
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
  useEffect(() => {
    if (!isOpen) return;
    armLoad();
    return () => {
      if (loadTimer.current) window.clearTimeout(loadTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const refresh = () => {
    if (!iframeRef.current) return;
    armLoad();
    iframeRef.current.src = engine.url;
  };

  // Switch proxy engine: reset the spinner and let the iframe reload via the
  // bound src. No-op if the same engine is picked.
  const changeEngine = (id: string) => {
    const next = ENGINES.find((e) => e.id === id);
    if (!next || next.id === engine.id) return;
    armLoad();
    setEngine(next);
  };

  const openPasswordModal = () => {
    setPasswordInput("");
    setPasswordError(false);
    setShowPasswordModal(true);
    setTimeout(() => passwordRef.current?.focus(), 50);
  };

  const submitPassword = () => {
    if (passwordInput === "CocoXontop") {
      setShowPasswordModal(false);
      setPasswordInput("");
      setPasswordError(false);
      setIsOpen(true);
    } else {
      setPasswordError(true);
      setPasswordInput("");
      setTimeout(() => passwordRef.current?.focus(), 50);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#4a4a4a]">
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
        <button
          onClick={openPasswordModal}
          className="absolute bottom-[18%] left-1/2 -translate-x-1/2 text-xs text-[#888888] underline underline-offset-2 hover:text-[#aaaaaa] transition-colors"
          data-testid="btn-request-access"
        >
          Request Access
        </button>
        <button
          onClick={toggleMute}
          className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/30 text-white/70 backdrop-blur-sm hover:bg-black/50 hover:text-white transition-colors"
          aria-label={muted ? "Turn music on" : "Turn music off"}
          data-testid="btn-toggle-music"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      <audio ref={audioRef} src={bgMusic} loop preload="auto" />


      {/* Password Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPasswordModal(false);
                setPasswordError(false);
              }
            }}
            data-testid="password-modal"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="w-full max-w-xs rounded-2xl bg-[#1a1d24] border border-[#2a2d34] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <p className="text-center text-sm font-semibold text-[#29b6d8]">
                Enter Access Code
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
                  if (e.key === "Enter") submitPassword();
                  if (e.key === "Escape") {
                    setShowPasswordModal(false);
                    setPasswordError(false);
                  }
                }}
                placeholder="Password"
                className="rounded-lg border border-[#2a2d34] bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-[#555] outline-none focus:border-[#29b6d8] transition-colors"
                data-testid="password-input"
                autoComplete="off"
              />
              {passwordError && (
                <p className="text-center text-xs text-red-400" data-testid="password-error">
                  Incorrect password. Try again.
                </p>
              )}
              <button
                onClick={submitPassword}
                className="rounded-lg bg-[#29b6d8] py-3 text-sm font-semibold text-white hover:bg-[#1fa3c4] active:scale-95 transition-all"
                data-testid="btn-submit-password"
              >
                Unlock
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation before entering (Shift+.) */}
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
                  className="flex-1 rounded-lg bg-[#29b6d8] py-3 text-sm font-semibold text-white hover:bg-[#1fa3c4] active:scale-95 transition-all"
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
                className="rounded-lg bg-[#29b6d8] py-3 text-sm font-semibold text-white hover:bg-[#1fa3c4] active:scale-95 transition-all"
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
                  setIsOpen(true);
                }}
                className="rounded-lg bg-[#29b6d8] py-3 text-sm font-semibold text-white hover:bg-[#1fa3c4] active:scale-95 transition-all"
                data-testid="btn-melvin-ok"
              >
                OK
              </button>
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
              </select>

              <div className="flex-1" />

              {/* Creator badge */}
              <div className="flex items-center gap-2 ml-1 shrink-0">
                <img
                  src={catImage}
                  alt="Joshua Melvin"
                  className="h-7 w-7 rounded-full object-cover border border-primary"
                  data-testid="creator-image"
                />
                <span className="text-xs text-muted-foreground hidden sm:block">
                  <span className="font-medium text-foreground">Joshua Melvin</span>
                  <span className="block opacity-50 italic text-[10px]">Does not believe me</span>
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

            {/* Embedded kiwi proxy browser */}
            <div className="flex-1 overflow-hidden relative">
              <iframe
                ref={iframeRef}
                src={engine.url}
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
    </div>
  );
}
