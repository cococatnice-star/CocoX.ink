import { pgTable, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";

// Single-row table (id is always 1) holding the owner-controlled, site-wide
// broadcast state: a live announcement banner and an "updating" lockout flag.
export const siteStateTable = pgTable("site_state", {
  id: integer("id").primaryKey(),
  announcement: text("announcement"),
  updateMode: boolean("update_mode").notNull().default(false),
  // Changes to a fresh value each time the owner triggers "play audio for
  // everyone"; clients play the sound when they see this token change.
  audioToken: text("audio_token"),
  // Changes to a fresh value when the owner cancels playback; clients stop the
  // sound when they see this token change.
  audioStopToken: text("audio_stop_token"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type SiteState = typeof siteStateTable.$inferSelect;
