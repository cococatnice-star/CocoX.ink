import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Domains that should no longer serve the app directly. Visitors here get a
// blank page and are immediately redirected to the current primary domain.
const REDIRECT_HOSTS = new Set(["cocox.wtf", "www.cocox.wtf"]);
const PRIMARY_ORIGIN = "https://cocox.ink";

if (REDIRECT_HOSTS.has(window.location.hostname)) {
  window.location.replace(
    PRIMARY_ORIGIN +
      window.location.pathname +
      window.location.search +
      window.location.hash,
  );
} else {
  createRoot(document.getElementById("root")!).render(<App />);
}
