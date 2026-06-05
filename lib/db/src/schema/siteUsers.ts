import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Lightweight presence registry. Logged-in clients upsert their account name so
// the owner can pick a specific person to push a video to. Anonymous visitors
// are never recorded (they can still be reached via the "everyone" target).
export const siteUsersTable = pgTable("site_users", {
  name: text("name").primaryKey(),
  lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
});

export type SiteUser = typeof siteUsersTable.$inferSelect;
