import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Input } from "@/components/ui/input";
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

      {/* Arch / shackle */}
      <path
        d="M32 92 L32 52 Q32 10 80 10 Q128 10 128 52 L128 92"
        stroke="url(#archGrad)"
        strokeWidth="22"
        strokeLinecap="round"
        fill="none"
        filter="url(#shadow)"
      />
      <path
        d="M32 92 L32 52 Q32 10 80 10 Q128 10 128 52 L128 92"
        stroke="#f0f0f0"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
        opacity="0.5"
        strokeDasharray="4 200"
        strokeDashoffset="-10"
      />

      {/* Lock body */}
      <rect x="14" y="86" width="132" height="98" rx="14" fill="url(#bodyGrad)" filter="url(#shadow)" />
      <rect x="14" y="86" width="132" height="20" rx="14" fill="#3de4ff" opacity="0.3" />

      {/* Shield on body */}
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
      {/* Shield checkmark */}
      <path
        d="M71 130 L77 136 L90 122"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Ellipse shadow under lock */}
      <ellipse cx="80" cy="190" rx="52" ry="8" fill="#000" opacity="0.25" />
    </svg>
  );
}

export default function Home() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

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

  const openUrl = (url: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    if (
      searchQuery.includes(".") &&
      !searchQuery.includes(" ") &&
      !searchQuery.startsWith("http")
    ) {
      openUrl(`https://${searchQuery}`);
    } else if (searchQuery.startsWith("http")) {
      openUrl(searchQuery);
    } else {
      openUrl(`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#4a4a4a]">
      {/* Disguise View — matches lualol.com style */}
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
      </div>

      {/* Hidden Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%", transition: { duration: 0 } }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 flex flex-col bg-background p-6 dark text-foreground overflow-y-auto"
            data-testid="hidden-panel"
          >
            <div className="mx-auto w-full max-w-4xl flex-1 flex flex-col">

              {/* Header */}
              <div className="flex items-center justify-between mb-6 mt-2">
                <h1 className="text-3xl font-extrabold tracking-tight text-primary">
                  CocoX
                </h1>
                <div className="flex items-center gap-4">
                  <img
                    src={catImage}
                    alt="Joshua Melvin"
                    className="h-12 w-12 rounded-full object-cover border-2 border-primary shadow-md"
                    data-testid="creator-image"
                  />
                  <p className="text-sm text-muted-foreground">
                    Made By <span className="font-semibold text-foreground">Joshua Melvin</span>
                    <br />
                    <span className="text-xs opacity-60 italic">Does not believe me</span>
                  </p>
                </div>
              </div>

              {/* Search Bar */}
              <div className="mb-8 relative">
                <form onSubmit={handleSearch} className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5" />
                  <Input
                    type="text"
                    placeholder="Search or enter URL"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-14 w-full rounded-2xl border-none bg-card pl-12 pr-4 text-lg shadow-sm focus-visible:ring-1 focus-visible:ring-primary"
                    data-testid="search-input"
                    autoFocus
                  />
                </form>
              </div>

              {/* Quick Links Grid */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 flex-1 content-start">
                {QUICK_LINKS.map((link) => (
                  <button
                    key={link.domain}
                    onClick={() => openUrl(`https://${link.domain}`)}
                    data-testid={`quick-link-${link.domain}`}
                    className="group flex flex-col items-center justify-center rounded-2xl bg-card p-6 transition-all hover:scale-105 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                  >
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${link.domain}&sz=64`}
                      alt={link.name}
                      className="mb-4 h-12 w-12 rounded-lg object-contain shadow-sm transition-transform group-hover:scale-110"
                    />
                    <span className="text-center text-sm font-medium text-card-foreground">
                      {link.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Hint Text */}
              <div className="mt-6 pt-4 text-center">
                <p className="text-xs text-muted-foreground/60">
                  Press Shift+. or Esc to hide
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
