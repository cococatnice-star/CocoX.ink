import { Router, type IRouter, type Request, type Response } from "express";
import { desc, eq, or, sql } from "drizzle-orm";
import { db, scriptUsersTable } from "@workspace/db";
import cocoxHubScript from "../assets/cocoxhub.lua";

const router: IRouter = Router();

// Public base used by the in-game guard to phone home. The script is fetched
// from the deployed domain, so we point the guard at it directly.
const PUBLIC_BASE = "https://cocox.wtf";

// Prepended to the served Lua. On launch it reports the executing Roblox
// player's UserId + name to /auth and, if that player has been blocked by the
// owner, kicks them out of the game before the rest of the script runs. Any
// network/parse failure fails open so the script still works for everyone else.
const authPreamble = `local function __cocoxGuard()
    local Players = game:GetService("Players")
    local HttpService = game:GetService("HttpService")
    local lp = Players.LocalPlayer
    local tries = 0
    while not lp and tries < 50 do
        task.wait(0.1)
        lp = Players.LocalPlayer
        tries = tries + 1
    end
    if not lp then return true end
    local url = "${PUBLIC_BASE}/api/CocoXhub/auth?uid="..tostring(lp.UserId).."&name="..HttpService:UrlEncode(lp.Name)
    local ok, res = pcall(function() return game:HttpGet(url) end)
    if not ok or not res then return true end
    local good, data = pcall(function() return HttpService:JSONDecode(res) end)
    if not good or type(data) ~= "table" then return true end
    if data.blocked then
        lp:Kick(data.message or "You have been blocked from CocoX Hub.")
        return false
    end
    return true
end
if not __cocoxGuard() then return end
`;

// Admin endpoints are guarded by COCOX_ADMIN_KEY (a shared env var). Returns
// true when the request is authorized, otherwise writes the error response.
function requireAdmin(req: Request, res: Response): boolean {
  const key = process.env.COCOX_ADMIN_KEY;
  if (!key) {
    res.status(503).json({ error: "admin disabled: COCOX_ADMIN_KEY not set" });
    return false;
  }
  const provided = req.get("x-admin-key") ?? "";
  if (provided !== key) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  return true;
}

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

  res.type("text/plain").send(authPreamble + "\n" + cocoxHubScript);
});

// Called by the in-game guard on launch: records the player and reports whether
// they are blocked. GET (so plain game:HttpGet works) with uid + name query.
router.get("/CocoXhub/auth", async (req, res) => {
  const uid = String(req.query.uid ?? "").trim();
  const name = String(req.query.name ?? "").trim() || "Unknown";
  if (!uid) {
    res.json({ blocked: false });
    return;
  }

  const rows = await db
    .insert(scriptUsersTable)
    .values({ userId: uid, username: name, runCount: 1, lastSeenAt: new Date() })
    .onConflictDoUpdate({
      target: scriptUsersTable.userId,
      set: {
        username: name,
        lastSeenAt: new Date(),
        runCount: sql`${scriptUsersTable.runCount} + 1`,
      },
    })
    .returning();

  const blocked = rows[0]?.blocked ?? false;
  res.json({
    blocked,
    message: blocked ? "You have been blocked from CocoX Hub." : undefined,
  });
});

// --- Owner-only management endpoints (guarded by COCOX_ADMIN_KEY) ---

// List everyone who has run the script, most recent first.
router.get("/CocoXhub/admin/users", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const rows = await db
    .select()
    .from(scriptUsersTable)
    .orderBy(desc(scriptUsersTable.lastSeenAt));
  res.json({ users: rows });
});

// Block a player by Roblox UserId or username (case-insensitive).
router.post("/CocoXhub/admin/block", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const target = String(req.body?.target ?? "").trim();
  if (!target) {
    res.status(400).json({ error: "target required" });
    return;
  }
  const rows = await db
    .update(scriptUsersTable)
    .set({ blocked: true })
    .where(
      or(
        eq(scriptUsersTable.userId, target),
        sql`lower(${scriptUsersTable.username}) = lower(${target})`,
      ),
    )
    .returning();
  res.json({ blocked: rows });
});

// Unblock a player by Roblox UserId or username (case-insensitive).
router.post("/CocoXhub/admin/unblock", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const target = String(req.body?.target ?? "").trim();
  if (!target) {
    res.status(400).json({ error: "target required" });
    return;
  }
  const rows = await db
    .update(scriptUsersTable)
    .set({ blocked: false })
    .where(
      or(
        eq(scriptUsersTable.userId, target),
        sql`lower(${scriptUsersTable.username}) = lower(${target})`,
      ),
    )
    .returning();
  res.json({ unblocked: rows });
});

export default router;
