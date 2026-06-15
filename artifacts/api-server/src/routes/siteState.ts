import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, siteStateTable } from "@workspace/db";
import {
  GetSiteStateResponse,
  UpdateSiteStateBody,
  UpdateSiteStateResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// The owner password. Defaults to the value the panel ships with, but can be
// overridden with an env var without a redeploy of the client.
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || "CocoXontop";

// The site state lives in a single fixed row.
const ROW_ID = 1;

async function readState(): Promise<{
  announcement: string | null;
  updateMode: boolean;
  shutdownMode: boolean;
  bypassMode: boolean;
  audioToken: string | null;
  audioStopToken: string | null;
  videoActive: boolean;
  videoSrc: string | null;
  videoTarget: string | null;
  videoCaption: string | null;
}> {
  const rows = await db
    .select()
    .from(siteStateTable)
    .where(eq(siteStateTable.id, ROW_ID));
  const row = rows[0];
  return {
    announcement: row?.announcement ?? null,
    updateMode: row?.updateMode ?? false,
    shutdownMode: row?.shutdownMode ?? false,
    bypassMode: row?.bypassMode ?? false,
    audioToken: row?.audioToken ?? null,
    audioStopToken: row?.audioStopToken ?? null,
    videoActive: row?.videoActive ?? false,
    videoSrc: row?.videoSrc ?? null,
    videoTarget: row?.videoTarget ?? null,
    videoCaption: row?.videoCaption ?? null,
  };
}

router.get("/site-state", async (_req, res) => {
  const state = await readState();
  res.json(GetSiteStateResponse.parse(state));
});

router.post("/site-state", async (req, res) => {
  const body = UpdateSiteStateBody.parse(req.body);

  if (body.password !== OWNER_PASSWORD) {
    res.status(401).json({ error: "Wrong owner password" });
    return;
  }

  const current = await readState();
  const next = {
    announcement:
      body.announcement !== undefined ? body.announcement : current.announcement,
    updateMode:
      body.updateMode !== undefined ? body.updateMode : current.updateMode,
    shutdownMode:
      body.shutdownMode !== undefined
        ? body.shutdownMode
        : current.shutdownMode,
    bypassMode:
      body.bypassMode !== undefined ? body.bypassMode : current.bypassMode,
    audioToken:
      body.audioToken !== undefined ? body.audioToken : current.audioToken,
    audioStopToken:
      body.audioStopToken !== undefined
        ? body.audioStopToken
        : current.audioStopToken,
    videoActive:
      body.videoActive !== undefined ? body.videoActive : current.videoActive,
    videoSrc: body.videoSrc !== undefined ? body.videoSrc : current.videoSrc,
    videoTarget:
      body.videoTarget !== undefined ? body.videoTarget : current.videoTarget,
    videoCaption:
      body.videoCaption !== undefined
        ? body.videoCaption
        : current.videoCaption,
  };

  await db
    .insert(siteStateTable)
    .values({
      id: ROW_ID,
      announcement: next.announcement,
      updateMode: next.updateMode,
      shutdownMode: next.shutdownMode,
      bypassMode: next.bypassMode,
      audioToken: next.audioToken,
      audioStopToken: next.audioStopToken,
      videoActive: next.videoActive,
      videoSrc: next.videoSrc,
      videoTarget: next.videoTarget,
      videoCaption: next.videoCaption,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: siteStateTable.id,
      set: {
        announcement: next.announcement,
        updateMode: next.updateMode,
        shutdownMode: next.shutdownMode,
        bypassMode: next.bypassMode,
        audioToken: next.audioToken,
        audioStopToken: next.audioStopToken,
        videoActive: next.videoActive,
        videoSrc: next.videoSrc,
        videoTarget: next.videoTarget,
        videoCaption: next.videoCaption,
        updatedAt: new Date(),
      },
    });

  const state = await readState();
  res.json(UpdateSiteStateResponse.parse(state));
});

export default router;
