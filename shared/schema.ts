import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─── Schedule Blocks (the plan — fixed reference data) ──────────────────────
export const scheduleBlocks = sqliteTable("schedule_blocks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  timeStart: text("time_start").notNull(),  // e.g. "09:15"
  timeEnd: text("time_end").notNull(),      // e.g. "10:45"
  label: text("label").notNull(),           // e.g. "React Learning"
  category: text("category").notNull(),     // "react" | "dashboard" | "shule" | "kids" | "break" | "admin"
  durationMin: integer("duration_min").notNull(),
  dayType: text("day_type").notNull(),      // "weekday" | "saturday"
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ─── Daily Logs (one row per block per day) ──────────────────────────────────
export const dailyLogs = sqliteTable("daily_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),                     // ISO "YYYY-MM-DD"
  blockId: integer("block_id").notNull(),            // FK to scheduleBlocks
  status: text("status").notNull().default("pending"), // "pending" | "completed" | "skipped" | "partial"
  note: text("note"),                               // short inline note
  completedAt: text("completed_at"),                // ISO timestamp when marked done
});

// ─── Daily Comments (freeform journal per day) ──────────────────────────────
export const dailyComments = sqliteTable("daily_comments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  comment: text("comment").notNull(),
  createdAt: text("created_at").notNull(),
});

// ─── Zod Insert Schemas ──────────────────────────────────────────────────────
export const insertScheduleBlockSchema = createInsertSchema(scheduleBlocks).omit({ id: true });
export const insertDailyLogSchema = createInsertSchema(dailyLogs).omit({ id: true });
export const insertDailyCommentSchema = createInsertSchema(dailyComments).omit({ id: true });

// ─── Types ───────────────────────────────────────────────────────────────────
export type ScheduleBlock = typeof scheduleBlocks.$inferSelect;
export type DailyLog = typeof dailyLogs.$inferSelect;
export type DailyComment = typeof dailyComments.$inferSelect;

export type InsertScheduleBlock = z.infer<typeof insertScheduleBlockSchema>;
export type InsertDailyLog = z.infer<typeof insertDailyLogSchema>;
export type InsertDailyComment = z.infer<typeof insertDailyCommentSchema>;
