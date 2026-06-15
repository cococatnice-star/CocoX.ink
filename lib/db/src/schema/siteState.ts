import { pgTable, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";

// Single-row table (id is always 1) holding the owner-controlled, site-wide
// broadcast state: a live announcement banner and an "updating" lockout flag.
export const siteStateTable = pgTable("site_state", {
  id: integer("id").primaryKey(),
  announcement: text("announcement"),
  updateMode: boolean("update_mode").notNull().default(false),
  // While true, every non-owner visitor sees a full-screen "ShutDown Hope you
  // Had Fun!" lockout with a looping background track. Persistent active state
  // (re-shows on reload) until the owner toggles Shutdown off.
  shutdownMode: boolean("shutdown_mode").notNull().default(false),
  // While true, every non-owner visitor sees a fake "Error Detected / Blocker
  // Bypassing" screen with scrolling fake code and a looping background track.
  bypassMode: boolean("bypass_mode").notNull().default(false),
  // Changes to a fresh value each time the owner triggers "play audio for
  // everyone"; clients play the sound when they see this token change.
  audioToken: text("audio_token"),
  // Changes to a fresh value when the owner cancels playback; clients stop the
  // sound when they see this token change.
  audioStopToken: text("audio_stop_token"),
  // Owner-forced video broadcast. While videoActive is true, every targeted
  // client shows the chosen video full screen with no way to close it (it even
  // reappears after a reload). videoTarget is "everyone" or a specific account
  // name; videoSrc is the id of the clip to play.
  videoActive: boolean("video_active").notNull().default(false),
  videoSrc: text("video_src"),
  videoTarget: text("video_target"),
  // Big caption shown over the forced video (e.g. "You are an idiot").
  videoCaption: text("video_caption"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type SiteState = typeof siteStateTable.$inferSelect;
