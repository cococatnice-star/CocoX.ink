import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Domains that should no longer serve the app directly. Visitors here get a
// blank page and are immediately redirected to the current primary domain.
const REDIRECT_HOSTS = new Set(["cocox.wtf", "www.cocox.wtf"]);
const PRIMARY_ORIGIN = "https://cocox.ink";

if (REDIRECT_HOSTS.has(window.location.hostname)) {
  // Carry a marker so the new domain knows this visitor was redirected from the
  // old one, and can show a "save the new link" notice after they log in.
  const target = new URL(PRIMARY_ORIGIN);
  target.pathname = window.location.pathname;
  target.search = window.location.search;
  target.hash = window.location.hash;
  target.searchParams.set("moved", "1");
  window.location.replace(target.toString());
} else {
  // If we arrived here via the old-domain redirect, remember it (the flag
  // survives the intro + login flow) and strip the marker from the URL.
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("moved") === "1") {
      localStorage.setItem("cocox_moved_notice", "1");
      params.delete("moved");
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + (query ? `?${query}` : "") + window.location.hash,
      );
    }
  } catch {
    /* storage/history unavailable; skip the notice */
  }
  createRoot(document.getElementById("root")!).render(<App />);
}
