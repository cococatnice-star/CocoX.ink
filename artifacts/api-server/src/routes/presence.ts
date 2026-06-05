import { Router, type IRouter } from "express";
import { desc, gte } from "drizzle-orm";
import { db, siteUsersTable } from "@workspace/db";
import {
  ReportPresenceBody,
  ReportPresenceResponse,
  ListUsersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// How far back a user counts as currently online for the owner's target picker.
// Clients ping every 60s, so a 90s window keeps live visitors listed while
// dropping anyone who has closed the tab (no more "seen a while ago" users).
const RECENT_WINDOW_MS = 90 * 1000;

router.post("/presence", async (req, res) => {
  const body = ReportPresenceBody.parse(req.body);
  const name = body.name.trim();
  if (!name) {
    res.json(ReportPresenceResponse.parse({ ok: false }));
    return;
  }

  await db
    .insert(siteUsersTable)
    .values({ name, lastSeenAt: new Date() })
    .onConflictDoUpdate({
      target: siteUsersTable.name,
      set: { lastSeenAt: new Date() },
    });

  res.json(ReportPresenceResponse.parse({ ok: true }));
});

router.get("/users", async (_req, res) => {
  const since = new Date(Date.now() - RECENT_WINDOW_MS);
  const rows = await db
    .select()
    .from(siteUsersTable)
    .where(gte(siteUsersTable.lastSeenAt, since))
    .orderBy(desc(siteUsersTable.lastSeenAt));

  res.json(ListUsersResponse.parse({ users: rows.map((r) => r.name) }));
});

export default router;
