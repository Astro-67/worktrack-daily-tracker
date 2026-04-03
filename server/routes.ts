import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { insertDailyLogSchema, insertDailyCommentSchema } from "@shared/schema";
import { z } from "zod";

export function registerRoutes(httpServer: Server, app: Express): Server {
  // ─── Schedule Blocks ────────────────────────────────────────────────────────
  app.get("/api/schedule-blocks", (req, res) => {
    const dayType = (req.query.dayType as string) || "weekday";
    const blocks = storage.getScheduleBlocks(dayType);
    res.json(blocks);
  });

  // ─── Daily Logs ─────────────────────────────────────────────────────────────
  app.get("/api/logs/:date", (req, res) => {
    const { date } = req.params;
    const logs = storage.getLogsForDate(date);
    res.json(logs);
  });

  app.post("/api/logs", (req, res) => {
    const parsed = insertDailyLogSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const log = storage.upsertLog(parsed.data);
    res.json(log);
  });

  app.patch("/api/logs/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const schema = z.object({ status: z.string(), note: z.string().optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const log = storage.updateLogStatus(id, parsed.data.status, parsed.data.note);
    if (!log) return res.status(404).json({ error: "Log not found" });
    res.json(log);
  });

  // ─── Daily Comments ──────────────────────────────────────────────────────────
  app.get("/api/comments/:date", (req, res) => {
    const { date } = req.params;
    const comments = storage.getCommentsForDate(date);
    res.json(comments);
  });

  app.post("/api/comments", (req, res) => {
    const parsed = insertDailyCommentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
    const comment = storage.addComment(parsed.data);
    res.json(comment);
  });

  app.delete("/api/comments/:id", (req, res) => {
    const id = parseInt(req.params.id);
    storage.deleteComment(id);
    res.json({ ok: true });
  });

  // ─── Stats / History ─────────────────────────────────────────────────────────
  app.get("/api/stats/recent", (req, res) => {
    const days = parseInt((req.query.days as string) || "30");
    const data = storage.getRecentLogs(days);
    res.json(data);
  });

  return httpServer;
}
