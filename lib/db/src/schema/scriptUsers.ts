import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
} from "drizzle-orm/pg-core";

// Registry of Roblox players who have run the CocoX hub script. The script
// reports the executing player's UserId + username on launch so the owner can
// see who is using it and block specific people. A blocked player is kicked
// from the game the next time they run the script.
export const scriptUsersTable = pgTable("script_users", {
  userId: text("user_id").primaryKey(),
  username: text("username").notNull(),
  blocked: boolean("blocked").notNull().default(false),
  runCount: integer("run_count").notNull().default(0),
  firstSeenAt: timestamp("first_seen_at").notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
});

export type ScriptUser = typeof scriptUsersTable.$inferSelect;
