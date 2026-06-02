import { useState, useEffect } from "react";
import { LockKeyhole, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Input } from "@/components/ui/input";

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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    if (
      searchQuery.includes(".") &&
      !searchQuery.includes(" ") &&
      !searchQuery.startsWith("http")
    ) {
      window.open(`https://${searchQuery}`, "_blank", "noopener,noreferrer");
    } else if (searchQuery.startsWith("http")) {
      window.open(searchQuery, "_blank", "noopener,noreferrer");
    } else {
      window.open(
        `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#4a4a4a]">
      {/* Disguise View */}
      <div
        className="flex min-h-screen flex-col items-center justify-center p-4 text-[#e0e0e0]"
        data-testid="disguise-page"
      >
        <div className="flex max-w-md flex-col items-center rounded-sm bg-[#3a3a3a] p-8 text-center shadow-lg border border-[#555555]">
          <LockKeyhole className="mb-4 h-12 w-12 text-[#29b6d8]" />
          <h1 className="mb-2 text-3xl font-bold tracking-tight text-[#29b6d8]">
            Restricted
          </h1>
          <p className="text-[#cccccc]">
            This website has been blocked by your administrator.
          </p>
        </div>
      </div>

      {/* Hidden Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%", transition: { duration: 0 } }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 flex flex-col bg-background p-6 dark text-foreground"
            data-testid="hidden-panel"
          >
            <div className="mx-auto w-full max-w-4xl flex-1 flex flex-col">
              {/* Search Bar */}
              <div className="mb-10 mt-8 relative">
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
                  <a
                    key={link.domain}
                    href={`https://${link.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`quick-link-${link.domain}`}
                    className="group flex flex-col items-center justify-center rounded-2xl bg-card p-6 transition-all hover:scale-105 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${link.domain}&sz=64`}
                      alt={link.name}
                      className="mb-4 h-12 w-12 rounded-lg object-contain shadow-sm transition-transform group-hover:scale-110"
                    />
                    <span className="text-center text-sm font-medium text-card-foreground">
                      {link.name}
                    </span>
                  </a>
                ))}
              </div>

              {/* Hint Text */}
              <div className="mt-auto pt-6 text-center">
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
