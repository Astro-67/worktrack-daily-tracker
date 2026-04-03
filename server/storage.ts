import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc } from "drizzle-orm";
import {
  scheduleBlocks, dailyLogs, dailyComments,
  type ScheduleBlock, type DailyLog, type DailyComment,
  type InsertScheduleBlock, type InsertDailyLog, type InsertDailyComment,
} from "@shared/schema";

const sqlite = new Database("./data.db");
const db = drizzle(sqlite);

// ─── Migrations ──────────────────────────────────────────────────────────────
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS schedule_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    time_start TEXT NOT NULL,
    time_end TEXT NOT NULL,
    label TEXT NOT NULL,
    category TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    day_type TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS daily_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    block_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    note TEXT,
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS daily_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// ─── Seed schedule blocks if empty ───────────────────────────────────────────
function seedScheduleBlocks() {
  const existing = db.select().from(scheduleBlocks).all();
  if (existing.length > 0) return;

  const weekdayBlocks: InsertScheduleBlock[] = [
    { timeStart: "09:00", timeEnd: "09:15", label: "Morning Kickoff", category: "admin", durationMin: 15, dayType: "weekday", description: "Review today's tasks, set goals for the day", sortOrder: 1 },
    { timeStart: "09:15", timeEnd: "10:45", label: "React Learning", category: "react", durationMin: 90, dayType: "weekday", description: "Structured React study — concepts, docs, tutorials, practice code", sortOrder: 2 },
    { timeStart: "10:45", timeEnd: "11:00", label: "Break", category: "break", durationMin: 15, dayType: "weekday", description: "Short walk, water, rest eyes", sortOrder: 3 },
    { timeStart: "11:00", timeEnd: "12:30", label: "Edugamez Dashboard", category: "dashboard", durationMin: 90, dayType: "weekday", description: "Feature development and bug fixes — highest priority project", sortOrder: 4 },
    { timeStart: "12:30", timeEnd: "13:15", label: "Lunch Break", category: "break", durationMin: 45, dayType: "weekday", description: "Full rest, no screens recommended", sortOrder: 5 },
    { timeStart: "13:15", timeEnd: "14:15", label: "Edugamez Dashboard", category: "dashboard", durationMin: 60, dayType: "weekday", description: "Continue feature work, resolve complex issues", sortOrder: 6 },
    { timeStart: "14:15", timeEnd: "14:30", label: "Break", category: "break", durationMin: 15, dayType: "weekday", description: "Short break, stretch", sortOrder: 7 },
    { timeStart: "14:30", timeEnd: "15:30", label: "Shule Yangu", category: "shule", durationMin: 60, dayType: "weekday", description: "New feature development — React/TS web app", sortOrder: 8 },
    { timeStart: "15:30", timeEnd: "15:45", label: "Break", category: "break", durationMin: 15, dayType: "weekday", description: "Recharge", sortOrder: 9 },
    { timeStart: "15:45", timeEnd: "16:30", label: "Edugamez Kids", category: "kids", durationMin: 45, dayType: "weekday", description: "Sound/Voice feature integration work", sortOrder: 10 },
    { timeStart: "16:30", timeEnd: "16:45", label: "Review & Docs", category: "admin", durationMin: 15, dayType: "weekday", description: "Document progress, push code to GitHub", sortOrder: 11 },
    { timeStart: "16:45", timeEnd: "17:00", label: "Daily Wrap-up", category: "admin", durationMin: 15, dayType: "weekday", description: "Plan tomorrow's tasks, review what was learned", sortOrder: 12 },
  ];

  const saturdayBlocks: InsertScheduleBlock[] = [
    { timeStart: "09:00", timeEnd: "09:15", label: "Morning Kickoff", category: "admin", durationMin: 15, dayType: "saturday", description: "Review week's progress", sortOrder: 1 },
    { timeStart: "09:15", timeEnd: "10:45", label: "React Learning", category: "react", durationMin: 90, dayType: "saturday", description: "Continue from the week or explore new React concepts", sortOrder: 2 },
    { timeStart: "10:45", timeEnd: "11:00", label: "Break", category: "break", durationMin: 15, dayType: "saturday", description: "", sortOrder: 3 },
    { timeStart: "11:00", timeEnd: "12:00", label: "Catch-up / Overflow", category: "dashboard", durationMin: 60, dayType: "saturday", description: "Finish any unfinished tasks from the week (any project)", sortOrder: 4 },
    { timeStart: "12:00", timeEnd: "12:30", label: "Shule Yangu", category: "shule", durationMin: 30, dayType: "saturday", description: "Light feature work or planning for the next week", sortOrder: 5 },
    { timeStart: "12:30", timeEnd: "13:15", label: "Lunch", category: "break", durationMin: 45, dayType: "saturday", description: "", sortOrder: 6 },
    { timeStart: "13:15", timeEnd: "14:15", label: "Edugamez Kids", category: "kids", durationMin: 60, dayType: "saturday", description: "Focused session on voice/sound features", sortOrder: 7 },
    { timeStart: "14:15", timeEnd: "14:30", label: "Break", category: "break", durationMin: 15, dayType: "saturday", description: "", sortOrder: 8 },
    { timeStart: "14:30", timeEnd: "15:15", label: "Weekly Review", category: "admin", durationMin: 45, dayType: "saturday", description: "Reflect on the week, update GitHub, plan next week", sortOrder: 9 },
    { timeStart: "15:15", timeEnd: "17:00", label: "Flex / Personal Time", category: "break", durationMin: 105, dayType: "saturday", description: "Optional extra work, side reading, or full rest", sortOrder: 10 },
  ];

  for (const block of [...weekdayBlocks, ...saturdayBlocks]) {
    db.insert(scheduleBlocks).values(block).run();
  }
}

seedScheduleBlocks();

// ─── IStorage Interface ───────────────────────────────────────────────────────
export interface IStorage {
  // Schedule Blocks
  getScheduleBlocks(dayType: string): ScheduleBlock[];

  // Daily Logs
  getLogsForDate(date: string): DailyLog[];
  upsertLog(data: InsertDailyLog): DailyLog;
  updateLogStatus(id: number, status: string, note?: string): DailyLog | undefined;

  // Daily Comments
  getCommentsForDate(date: string): DailyComment[];
  addComment(data: InsertDailyComment): DailyComment;
  deleteComment(id: number): void;

  // Stats
  getRecentLogs(days: number): { date: string; logs: DailyLog[] }[];
}

// ─── Storage Implementation ───────────────────────────────────────────────────
export class Storage implements IStorage {
  getScheduleBlocks(dayType: string): ScheduleBlock[] {
    return db.select().from(scheduleBlocks).where(eq(scheduleBlocks.dayType, dayType)).all();
  }

  getLogsForDate(date: string): DailyLog[] {
    return db.select().from(dailyLogs).where(eq(dailyLogs.date, date)).all();
  }

  upsertLog(data: InsertDailyLog): DailyLog {
    // Check if log exists for this date + block
    const existing = db.select().from(dailyLogs)
      .where(and(eq(dailyLogs.date, data.date), eq(dailyLogs.blockId, data.blockId)))
      .get();

    if (existing) {
      db.update(dailyLogs)
        .set({ status: data.status, note: data.note ?? existing.note, completedAt: data.completedAt ?? existing.completedAt })
        .where(eq(dailyLogs.id, existing.id))
        .run();
      return db.select().from(dailyLogs).where(eq(dailyLogs.id, existing.id)).get()!;
    } else {
      return db.insert(dailyLogs).values(data).returning().get();
    }
  }

  updateLogStatus(id: number, status: string, note?: string): DailyLog | undefined {
    const completedAt = status === "completed" ? new Date().toISOString() : undefined;
    db.update(dailyLogs)
      .set({ status, note: note ?? undefined, completedAt })
      .where(eq(dailyLogs.id, id))
      .run();
    return db.select().from(dailyLogs).where(eq(dailyLogs.id, id)).get();
  }

  getCommentsForDate(date: string): DailyComment[] {
    return db.select().from(dailyComments).where(eq(dailyComments.date, date)).all();
  }

  addComment(data: InsertDailyComment): DailyComment {
    return db.insert(dailyComments).values(data).returning().get();
  }

  deleteComment(id: number): void {
    db.delete(dailyComments).where(eq(dailyComments.id, id)).run();
  }

  getRecentLogs(days: number): { date: string; logs: DailyLog[] }[] {
    const allLogs = db.select().from(dailyLogs).orderBy(desc(dailyLogs.date)).all();
    const byDate = new Map<string, DailyLog[]>();
    for (const log of allLogs) {
      if (!byDate.has(log.date)) byDate.set(log.date, []);
      byDate.get(log.date)!.push(log);
    }
    const uniqueDates = [...byDate.keys()].slice(0, days);
    return uniqueDates.map((date) => ({ date, logs: byDate.get(date)! }));
  }
}

export const storage = new Storage();
