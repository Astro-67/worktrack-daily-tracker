import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format, isWeekend, isSaturday } from "date-fns";
import type { ScheduleBlock, DailyLog, DailyComment } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle2, Circle, MinusCircle, Clock3,
  MessageSquarePlus, Trash2, ChevronLeft, ChevronRight,
  StickyNote, TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function toDateStr(d: Date) { return format(d, "yyyy-MM-dd"); }
function getDayType(d: Date): string {
  const day = d.getDay();
  return day === 0 ? "sunday" : day === 6 ? "saturday" : "weekday";
}
function getCategoryClass(cat: string) {
  const map: Record<string, string> = {
    react: "cat-react", dashboard: "cat-dashboard",
    shule: "cat-shule", kids: "cat-kids",
    break: "cat-break", admin: "cat-admin",
  };
  return map[cat] || "cat-admin";
}
function getCategoryLabel(cat: string) {
  const map: Record<string, string> = {
    react: "React", dashboard: "Dashboard",
    shule: "Shule Yangu", kids: "Edugamez Kids",
    break: "Break", admin: "Admin",
  };
  return map[cat] || cat;
}
const STATUS_CYCLE: Record<string, string> = {
  pending: "completed",
  completed: "skipped",
  skipped: "partial",
  partial: "pending",
};
const STATUS_ICONS: Record<string, JSX.Element> = {
  completed: <CheckCircle2 size={18} className="text-green-400" />,
  skipped:   <MinusCircle  size={18} className="text-red-400" />,
  partial:   <Clock3       size={18} className="text-orange-400" />,
  pending:   <Circle       size={18} className="text-muted-foreground" />,
};
const STATUS_LABEL: Record<string, string> = {
  completed: "Completed",
  skipped:   "Skipped",
  partial:   "Partial",
  pending:   "Pending",
};

// ─── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">{label}</div>
      <div className={cn("text-2xl font-bold tabular-nums count-anim", color || "text-foreground")}>{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

// ─── Block Row ────────────────────────────────────────────────────────────────
function BlockRow({
  block, log, onToggle, onNote,
}: {
  block: ScheduleBlock;
  log?: DailyLog;
  onToggle: (blockId: number, currentStatus: string, logId?: number) => void;
  onNote: (block: ScheduleBlock, log?: DailyLog) => void;
}) {
  const status = log?.status || "pending";
  const isBreak = block.category === "break";

  return (
    <div
      className={cn(
        "group flex items-center gap-3 px-4 py-3 rounded-lg border border-transparent transition-all",
        `status-${status}`,
        isBreak ? "opacity-60" : "hover:bg-accent/30 hover:border-border/50 cursor-pointer",
      )}
      data-testid={`block-row-${block.id}`}
    >
      {/* Toggle */}
      <button
        className="flex-shrink-0 transition-transform hover:scale-110"
        onClick={() => !isBreak && onToggle(block.id, status, log?.id)}
        aria-label={`Toggle ${block.label}`}
        disabled={isBreak}
        data-testid={`block-toggle-${block.id}`}
      >
        {STATUS_ICONS[status]}
      </button>

      {/* Time */}
      <span className="text-xs font-mono text-muted-foreground w-24 flex-shrink-0 tabular-nums">
        {block.timeStart}–{block.timeEnd}
      </span>

      {/* Label */}
      <div className="flex-1 min-w-0">
        <span className={cn("text-sm font-medium", status === "skipped" && "line-through text-muted-foreground")}>
          {block.label}
        </span>
        {log?.note && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">{log.note}</p>
        )}
      </div>

      {/* Category badge */}
      <span className={cn("hidden sm:inline-flex text-xs px-2 py-0.5 rounded-full border font-medium", getCategoryClass(block.category))}>
        {getCategoryLabel(block.category)}
      </span>

      {/* Status badge */}
      {!isBreak && (
        <span className="text-xs text-muted-foreground hidden md:block w-16 text-right">
          {STATUS_LABEL[status]}
        </span>
      )}

      {/* Duration */}
      <span className="text-xs text-muted-foreground w-12 text-right flex-shrink-0">
        {block.durationMin}m
      </span>

      {/* Note button */}
      {!isBreak && (
        <button
          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition-opacity"
          onClick={(e) => { e.stopPropagation(); onNote(block, log); }}
          aria-label="Add note"
          data-testid={`block-note-${block.id}`}
        >
          <StickyNote size={14} />
        </button>
      )}
    </div>
  );
}

// ─── Note Modal ───────────────────────────────────────────────────────────────
function NoteModal({
  block, log, date,
  onClose,
}: {
  block: ScheduleBlock; log?: DailyLog; date: string;
  onClose: () => void;
}) {
  const [note, setNote] = useState(log?.note || "");
  const { toast } = useToast();

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (log) {
        return apiRequest("PATCH", `/api/logs/${log.id}`, { status: log.status, note });
      } else {
        return apiRequest("POST", "/api/logs", { date, blockId: block.id, status: "pending", note });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/logs", date] });
      toast({ description: "Note saved." });
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="bg-card border border-border rounded-xl p-5 w-full max-w-md mx-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-sm font-semibold text-foreground">{block.label}</div>
            <div className="text-xs text-muted-foreground">{block.timeStart}–{block.timeEnd}</div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Close">✕</button>
        </div>
        <Textarea
          className="bg-background border-border text-foreground placeholder:text-muted-foreground resize-none text-sm"
          placeholder="What did you work on? Any blockers? Notes for tomorrow..."
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          data-testid="note-textarea"
        />
        <div className="flex justify-end gap-2 mt-3">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} data-testid="save-note-btn">
            {saveMutation.isPending ? "Saving…" : "Save Note"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Today Page ───────────────────────────────────────────────────────────────
export default function TodayPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [noteModal, setNoteModal] = useState<{ block: ScheduleBlock; log?: DailyLog } | null>(null);
  const [comment, setComment] = useState("");
  const { toast } = useToast();

  const dateStr = toDateStr(currentDate);
  const dayType = getDayType(currentDate);
  const isSunday = currentDate.getDay() === 0;

  const { data: blocks, isLoading: blocksLoading } = useQuery<ScheduleBlock[]>({
    queryKey: ["/api/schedule-blocks", dayType],
    queryFn: () => apiRequest("GET", `/api/schedule-blocks?dayType=${dayType === "sunday" ? "weekday" : dayType}`).then(r => r.json()),
    enabled: !isSunday,
  });

  const { data: logs, isLoading: logsLoading } = useQuery<DailyLog[]>({
    queryKey: ["/api/logs", dateStr],
    queryFn: () => apiRequest("GET", `/api/logs/${dateStr}`).then(r => r.json()),
  });

  const { data: comments, isLoading: commentsLoading } = useQuery<DailyComment[]>({
    queryKey: ["/api/comments", dateStr],
    queryFn: () => apiRequest("GET", `/api/comments/${dateStr}`).then(r => r.json()),
  });

  const logMap = useMemo(() => {
    const m = new Map<number, DailyLog>();
    logs?.forEach((l) => m.set(l.blockId, l));
    return m;
  }, [logs]);

  const toggleMutation = useMutation({
    mutationFn: async ({ blockId, currentStatus, logId }: { blockId: number; currentStatus: string; logId?: number }) => {
      const nextStatus = STATUS_CYCLE[currentStatus] || "completed";
      if (logId) {
        return apiRequest("PATCH", `/api/logs/${logId}`, { status: nextStatus });
      } else {
        const completedAt = nextStatus === "completed" ? new Date().toISOString() : undefined;
        return apiRequest("POST", "/api/logs", { date: dateStr, blockId, status: nextStatus, completedAt });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/logs", dateStr] }),
  });

  const addCommentMutation = useMutation({
    mutationFn: async () =>
      apiRequest("POST", "/api/comments", { date: dateStr, comment, createdAt: new Date().toISOString() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/comments", dateStr] });
      setComment("");
      toast({ description: "Comment added." });
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/comments/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/comments", dateStr] }),
  });

  // KPIs
  const workBlocks = blocks?.filter((b) => b.category !== "break") || [];
  const completedCount = workBlocks.filter((b) => logMap.get(b.id)?.status === "completed").length;
  const skippedCount = workBlocks.filter((b) => logMap.get(b.id)?.status === "skipped").length;
  const partialCount = workBlocks.filter((b) => logMap.get(b.id)?.status === "partial").length;
  const progressPct = workBlocks.length > 0 ? Math.round((completedCount / workBlocks.length) * 100) : 0;

  const isToday = toDateStr(new Date()) === dateStr;
  const dayLabel = isToday ? "Today" : format(currentDate, "EEEE");

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border px-6 py-4 flex items-center justify-between bg-card/50">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-foreground">{dayLabel}'s Schedule</h1>
            {isToday && <Badge variant="outline" className="text-primary border-primary/40 text-xs">Live</Badge>}
          </div>
          <div className="text-sm text-muted-foreground">{format(currentDate, "EEEE, MMMM d, yyyy")}</div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setCurrentDate(d => { const n = new Date(d); n.setDate(n.getDate() - 1); return n; })} data-testid="prev-day">
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())} className="text-xs" data-testid="today-btn">
            Today
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setCurrentDate(d => { const n = new Date(d); n.setDate(n.getDate() + 1); return n; })} data-testid="next-day">
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Sunday off */}
          {isSunday && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="text-5xl mb-4">🌴</div>
              <h2 className="text-lg font-semibold text-foreground">Sunday — Rest Day</h2>
              <p className="text-sm text-muted-foreground mt-1">No schedule. Recharge for the week ahead.</p>
            </div>
          )}

          {!isSunday && (
            <>
              {/* KPI Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <KpiCard
                  label="Progress"
                  value={`${progressPct}%`}
                  sub={`${completedCount} / ${workBlocks.length} blocks`}
                  color={progressPct === 100 ? "text-green-400" : "text-primary"}
                />
                <KpiCard label="Completed" value={completedCount} color="text-green-400" />
                <KpiCard label="Partial" value={partialCount} color="text-orange-400" />
                <KpiCard label="Skipped" value={skippedCount} color="text-red-400" />
              </div>

              {/* Progress bar */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Daily Progress</span>
                  <span className="text-xs font-bold text-foreground tabular-nums">{progressPct}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${progressPct}%`,
                      background: progressPct === 100
                        ? "hsl(142 70% 45%)"
                        : "hsl(234 89% 66%)",
                    }}
                  />
                </div>
              </div>

              {/* Schedule table */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    {dayType === "saturday" ? "Saturday Schedule" : "Weekday Schedule"}
                  </span>
                  <span className="text-xs text-muted-foreground">Click a row to toggle status</span>
                </div>

                <div className="divide-y divide-border/50">
                  {(blocksLoading || logsLoading) ? (
                    Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-3">
                        <Skeleton className="w-4 h-4 rounded-full" />
                        <Skeleton className="w-20 h-3" />
                        <Skeleton className="flex-1 h-3" />
                        <Skeleton className="w-16 h-5 rounded-full" />
                      </div>
                    ))
                  ) : (
                    blocks?.sort((a, b) => a.sortOrder - b.sortOrder).map((block) => (
                      <BlockRow
                        key={block.id}
                        block={block}
                        log={logMap.get(block.id)}
                        onToggle={(blockId, currentStatus, logId) =>
                          toggleMutation.mutate({ blockId, currentStatus, logId })
                        }
                        onNote={(b, l) => setNoteModal({ block: b, log: l })}
                      />
                    ))
                  )}
                </div>

                {/* Legend */}
                <div className="px-4 py-3 border-t border-border bg-muted/20 flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {[
                    { icon: <CheckCircle2 size={12} className="text-green-400" />, label: "Completed" },
                    { icon: <Clock3       size={12} className="text-orange-400" />, label: "Partial" },
                    { icon: <MinusCircle  size={12} className="text-red-400" />, label: "Skipped" },
                    { icon: <Circle       size={12} />, label: "Pending" },
                  ].map(({ icon, label }) => (
                    <div key={label} className="flex items-center gap-1.5">{icon}<span>{label}</span></div>
                  ))}
                </div>
              </div>

              {/* Comments section */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                  <MessageSquarePlus size={15} className="text-primary" />
                  <span className="text-sm font-semibold text-foreground">Daily Journal</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex gap-2">
                    <Textarea
                      className="bg-background border-border text-foreground placeholder:text-muted-foreground resize-none text-sm flex-1"
                      placeholder="How did today go? Any blockers? Wins? Notes for tomorrow..."
                      rows={2}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      data-testid="comment-textarea"
                    />
                    <Button
                      size="sm"
                      className="self-end"
                      disabled={!comment.trim() || addCommentMutation.isPending}
                      onClick={() => addCommentMutation.mutate()}
                      data-testid="add-comment-btn"
                    >
                      Add
                    </Button>
                  </div>

                  {commentsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-3/4" />
                    </div>
                  ) : comments && comments.length > 0 ? (
                    <div className="space-y-2">
                      {comments.map((c) => (
                        <div key={c.id} className="group flex items-start gap-2 bg-muted/30 rounded-lg px-3 py-2.5" data-testid={`comment-${c.id}`}>
                          <div className="flex-1 text-sm text-foreground/90 leading-relaxed">{c.comment}</div>
                          <button
                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 transition-opacity flex-shrink-0 mt-0.5"
                            onClick={() => deleteCommentMutation.mutate(c.id)}
                            aria-label="Delete comment"
                            data-testid={`delete-comment-${c.id}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-muted-foreground">
                      <StickyNote size={24} className="mx-auto mb-2 opacity-40" />
                      <p className="text-xs">No notes yet. Add a journal entry above.</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Note modal */}
      {noteModal && (
        <NoteModal
          block={noteModal.block}
          log={noteModal.log}
          date={dateStr}
          onClose={() => setNoteModal(null)}
        />
      )}
    </div>
  );
}
