import { useState, useEffect, useRef, useCallback } from "react";
import { Search, ArrowLeft, ArrowRight, RotateCw, Home as HomeIcon, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import catImage from "@assets/OIP_1780362088576.png";
import blockedImage from "@assets/60f1c72b3ee90b01ad321242_Blocked_Websites_Blog__1780363646921.png";

const QUICK_LINKS = [
  { name: "DuckDuckGo", domain: "duckduckgo.com" },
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
        fullUrl = `https://duckduckgo.com/?q=${encodeURIComponent(fullUrl)}`;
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

  const handleIframeLoad = () => {
    setLoading(false);
    if (!currentUrl) return;
    try {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      const loc = win.location;
      // Proxied pages load from our own origin at /api/proxy. If the iframe is
      // on our origin but NOT at the proxy path, the site escaped the proxy
      // (e.g. a direct location.href = "/foo" navigation). Re-route it.
      if (
        loc.origin === window.location.origin &&
        !loc.pathname.startsWith("/api/proxy")
      ) {
        const lastOrigin = new URL(currentUrl).origin;
        const intended = lastOrigin + loc.pathname + loc.search + loc.hash;
        if (iframeRef.current) {
          setLoading(true);
          iframeRef.current.src = `/api/proxy?url=${encodeURIComponent(intended)}`;
        }
      }
    } catch {
      // Cross-origin access throws once a real external page is loaded — ignore.
    }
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
                    onLoad={handleIframeLoad}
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
