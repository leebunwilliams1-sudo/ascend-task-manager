import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Achiever"),
  dailyGoal: integer("daily_goal").notNull().default(5),
  soundOn: boolean("sound_on").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tasks = pgTable(
  "tasks",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id").notNull().default(1),
    title: text("title").notNull(),
    notes: text("notes"),
    category: text("category").notNull().default("Work"),
    priority: text("priority").notNull().default("medium"),
    points: integer("points").notNull().default(20),
    awardedPoints: integer("awarded_points").notNull().default(0),
    dueDate: text("due_date"),
    completed: boolean("completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("tasks_profile_idx").on(table.profileId)],
);

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id").notNull().default(1),
    taskId: integer("task_id"),
    kind: text("kind").notNull(),
    label: text("label").notNull().default(""),
    points: integer("points").notNull().default(0),
    day: text("day").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("events_profile_idx").on(table.profileId)],
);

export const achievements = pgTable(
  "achievements",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id").notNull().default(1),
    code: text("code").notNull(),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("achievements_profile_code_idx").on(table.profileId, table.code)],
);

export const quoteLikes = pgTable(
  "quote_likes",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id").notNull().default(1),
    quoteKey: text("quote_key").notNull(),
    quoteText: text("quote_text").notNull(),
    author: text("author").notNull().default("Unknown"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("quote_likes_profile_key_idx").on(table.profileId, table.quoteKey)],
);

export type ProfileRow = typeof profiles.$inferSelect;
export type TaskRow = typeof tasks.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type AchievementRow = typeof achievements.$inferSelect;
export type QuoteLikeRow = typeof quoteLikes.$inferSelect;
