import { useState, useEffect, useRef, useCallback } from "react";
import { Search, ArrowLeft, ArrowRight, RotateCw, Home as HomeIcon, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import catImage from "@assets/OIP_1780362088576.png";

const QUICK_LINKS = [
  { name: "Google", domain: "google.com" },
  { name: "YouTube", domain: "youtube.com" },
  { name: "Coolmath Games", domain: "coolmathgames.com" },
  { name: "Slope Game", domain: "slope-game.com" },
  { name: "1v1.LOL", domain: "1v1.lol" },
  { name: "Poki", domain: "poki.com" },
  { name: "Scratch", domain: "scratch.mit.edu" },
  { name: "GitHub", domain: "github.com" },
  { name: "Khan Academy", domain: "khanacademy.org" },
  { name: "Unblocked Games 66", domain: "unblocked-games66.com" },
];

function PadlockIcon() {
  return (
    <svg
      width="160"
      height="190"
      viewBox="0 0 160 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-2xl"
    >
      <defs>
        <linearGradient id="archGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c8c8c8" />
          <stop offset="50%" stopColor="#e8e8e8" />
          <stop offset="100%" stopColor="#a0a0a0" />
        </linearGradient>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2dd4ea" />
          <stop offset="60%" stopColor="#1ab4d0" />
          <stop offset="100%" stopColor="#0e8fa8" />
        </linearGradient>
        <linearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5ee8ff" />
          <stop offset="100%" stopColor="#0fa8c8" />
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity="0.4" />
        </filter>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M32 92 L32 52 Q32 10 80 10 Q128 10 128 52 L128 92"
        stroke="url(#archGrad)"
        strokeWidth="22"
        strokeLinecap="round"
        fill="none"
        filter="url(#shadow)"
      />
      <rect x="14" y="86" width="132" height="98" rx="14" fill="url(#bodyGrad)" filter="url(#shadow)" />
      <rect x="14" y="86" width="132" height="20" rx="14" fill="#3de4ff" opacity="0.3" />
      <path
        d="M80 104 L62 114 L62 132 Q62 148 80 156 Q98 148 98 132 L98 114 Z"
        fill="url(#shieldGrad)"
        filter="url(#glow)"
      />
      <path
        d="M80 110 L67 118 L67 132 Q67 144 80 151 Q93 144 93 132 L93 118 Z"
        fill="#1ab4d0"
        opacity="0.5"
      />
      <path
        d="M71 130 L77 136 L90 122"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <ellipse cx="80" cy="190" rx="52" ry="8" fill="#000" opacity="0.25" />
    </svg>
  );
}

export default function Home() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentUrl, setCurrentUrl] = useState("");
  const [addressBar, setAddressBar] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ">" && e.shiftKey) {
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navigate = useCallback((url: string) => {
    let fullUrl = url.trim();
    if (!fullUrl) return;
    if (!fullUrl.startsWith("http://") && !fullUrl.startsWith("https://")) {
      if (fullUrl.includes(".") && !fullUrl.includes(" ")) {
        fullUrl = "https://" + fullUrl;
      } else {
        fullUrl = `https://www.google.com/search?q=${encodeURIComponent(fullUrl)}`;
      }
    }
    setCurrentUrl(fullUrl);
    setAddressBar(fullUrl);
    setLoading(true);
    setHistory((prev) => {
      const newHist = prev.slice(0, historyIndex + 1);
      newHist.push(fullUrl);
      setHistoryIndex(newHist.length - 1);
      return newHist;
    });
  }, [historyIndex]);

  const goBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const url = history[newIndex];
      setCurrentUrl(url);
      setAddressBar(url);
      setLoading(true);
    }
  };

  const goForward = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const url = history[newIndex];
      setCurrentUrl(url);
      setAddressBar(url);
      setLoading(true);
    }
  };

  const proxiedSrc = currentUrl
    ? `/api/proxy?url=${encodeURIComponent(currentUrl)}`
    : "";

  const refresh = () => {
    if (iframeRef.current && currentUrl) {
      setLoading(true);
      iframeRef.current.src = proxiedSrc;
    }
  };

  const goHome = () => {
    setCurrentUrl("");
    setAddressBar("");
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

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(addressBar);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#4a4a4a]">
      {/* Disguise View */}
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-2 p-4"
        data-testid="disguise-page"
      >
        <h1 className="text-4xl font-bold tracking-tight text-[#29b6d8]">
          Restricted
        </h1>
        <p className="mb-8 text-[#cccccc] text-base">
          This website has been blocked by your administrator.
        </p>
        <PadlockIcon />
        <button
          onClick={openPasswordModal}
          className="mt-10 text-xs text-[#888888] underline underline-offset-2 hover:text-[#aaaaaa] transition-colors"
          data-testid="btn-request-access"
        >
          Request Access
        </button>
      </div>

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
              {/* Brand + creator */}
              <span className="text-base font-extrabold text-primary mr-1 shrink-0">CocoX</span>

              {/* Nav buttons */}
              <button
                onClick={goBack}
                disabled={historyIndex <= 0}
                className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30 transition-colors"
                data-testid="btn-back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                onClick={goForward}
                disabled={historyIndex >= history.length - 1}
                className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30 transition-colors"
                data-testid="btn-forward"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={refresh}
                disabled={!currentUrl}
                className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30 transition-colors"
                data-testid="btn-refresh"
              >
                <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                onClick={goHome}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                data-testid="btn-home"
              >
                <HomeIcon className="h-4 w-4" />
              </button>

              {/* Address bar */}
              <form onSubmit={handleAddressSubmit} className="flex-1 flex items-center relative">
                <Search className="absolute left-3 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  value={addressBar}
                  onChange={(e) => setAddressBar(e.target.value)}
                  placeholder="Search or enter URL..."
                  className="w-full rounded-full bg-muted pl-8 pr-4 py-1.5 text-sm outline-none focus:ring-1 focus:ring-primary text-foreground placeholder:text-muted-foreground"
                  data-testid="search-input"
                />
              </form>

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

            {/* Content area */}
            <div className="flex-1 overflow-hidden relative">
              {/* Home screen — quick links grid */}
              {!currentUrl && (
                <div className="h-full overflow-y-auto p-6">
                  <div className="mx-auto max-w-4xl">
                    <p className="mb-6 text-center text-sm text-muted-foreground">
                      Pick a site to open it right here — no new tab
                    </p>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {QUICK_LINKS.map((link) => (
                        <button
                          key={link.domain}
                          onClick={() => navigate(`https://${link.domain}`)}
                          data-testid={`quick-link-${link.domain}`}
                          className="group flex flex-col items-center justify-center rounded-2xl bg-card p-6 transition-all hover:scale-105 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                        >
                          <img
                            src={`https://www.google.com/s2/favicons?domain=${link.domain}&sz=64`}
                            alt={link.name}
                            className="mb-3 h-12 w-12 rounded-lg object-contain shadow-sm transition-transform group-hover:scale-110"
                          />
                          <span className="text-center text-sm font-medium text-card-foreground">
                            {link.name}
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-8 text-center text-xs text-muted-foreground/50">
                      Press Shift+. or Esc to hide
                    </p>
                  </div>
                </div>
              )}

              {/* Embedded browser iframe */}
              {currentUrl && (
                <>
                  <iframe
                    ref={iframeRef}
                    src={proxiedSrc}
                    className="h-full w-full border-0"
                    onLoad={() => setLoading(false)}
                    onError={() => setLoading(false)}
                    data-testid="browser-iframe"
                    title="browser"
                    allow="fullscreen"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation"
                  />
                  {/* Blocked-site overlay */}
                  {!loading && (
                    <div
                      id="blocked-hint"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0"
                    />
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
