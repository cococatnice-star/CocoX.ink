import { Router, type IRouter } from "express";
import cocoxHubScript from "../assets/cocoxhub.lua";

const router: IRouter = Router();

// Branded "protected" page shown when the hub URL is opened in a browser.
const protectedPage = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CocoX Api</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle at 50% 30%, #1a1207 0%, #0a0a0a 60%, #000 100%);
        color: #fff;
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        text-align: center;
        padding: 24px;
      }
      .card {
        max-width: 440px;
        background: rgba(20, 20, 20, 0.7);
        border: 1px solid rgba(249, 115, 22, 0.35);
        border-radius: 18px;
        padding: 40px 32px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
        backdrop-filter: blur(8px);
      }
      .badge {
        width: 64px;
        height: 64px;
        margin: 0 auto 20px;
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 30px;
        background: rgba(249, 115, 22, 0.15);
        border: 1px solid rgba(249, 115, 22, 0.5);
      }
      h1 {
        font-size: 22px;
        font-weight: 800;
        margin-bottom: 10px;
        letter-spacing: -0.02em;
      }
      .brand { color: #f97316; }
      p {
        color: #a3a3a3;
        font-size: 14px;
        line-height: 1.6;
        margin-bottom: 28px;
      }
      a.home {
        display: inline-block;
        background: #f97316;
        color: #fff;
        text-decoration: none;
        font-weight: 700;
        font-size: 14px;
        padding: 12px 26px;
        border-radius: 999px;
        transition: background 0.15s ease, transform 0.15s ease;
      }
      a.home:hover { background: #ea6a0d; transform: translateY(-1px); }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="badge">&#128274;</div>
      <h1>This API is protected by <span class="brand">CocoX Api</span></h1>
      <p>Nice try &mdash; this endpoint is locked down and not meant to be opened in a browser.</p>
      <a class="home" href="/">Return Back Home</a>
    </div>
  </body>
</html>`;

// Browsers send an Accept header that includes text/html (and navigations set
// Sec-Fetch-Mode: navigate). Roblox executors (game:HttpGet) do not, so we use
// that to serve the raw Lua to scripts while showing the locked page to people.
router.get("/CocoXhub", (req, res) => {
  const accept = String(req.headers["accept"] ?? "");
  const secFetchMode = String(req.headers["sec-fetch-mode"] ?? "");
  const isBrowser =
    accept.includes("text/html") || secFetchMode === "navigate";

  if (isBrowser) {
    res.type("html").send(protectedPage);
    return;
  }

  res.type("text/plain").send(cocoxHubScript);
});

export default router;
