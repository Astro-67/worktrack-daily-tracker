import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { format, parseISO } from "date-fns";
import type { DailyLog, ScheduleBlock } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, MinusCircle, Clock3, Circle, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_ICONS: Record<string, JSX.Element> = {
  completed: <CheckCircle2 size={13} className="text-green-400" />,
  skipped:   <MinusCircle  size={13} className="text-red-400" />,
  partial:   <Clock3       size={13} className="text-orange-400" />,
  pending:   <Circle       size={13} className="text-muted-foreground" />,
};
const STATUS_COLORS: Record<string, string> = {
  completed: "bg-green-500/20 text-green-400 border-green-500/30",
  skipped:   "bg-red-500/20 text-red-400 border-red-500/30",
  partial:   "bg-orange-500/20 text-orange-400 border-orange-500/30",
  pending:   "bg-muted text-muted-foreground border-border",
};

function DayCard({ date, logs, blocks }: { date: string; logs: DailyLog[]; blocks: ScheduleBlock[] }) {
  const workLogs = logs.filter((l) => {
    const block = blocks.find((b) => b.id === l.blockId);
    return block && block.category !== "break";
  });
  const completedCount = workLogs.filter((l) => l.status === "completed").length;
  const totalWork = blocks.filter((b) => b.category !== "break" && (b.dayType === "weekday" || b.dayType === "saturday")).length;
  const progressPct = totalWork > 0 ? Math.round((completedCount / Math.max(totalWork, workLogs.length || 1)) * 100) : 0;

  const parsed = parseISO(date);
  const dayName = format(parsed, "EEE");
  const dayNum  = format(parsed, "d");
  const month   = format(parsed, "MMM yyyy");

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden hover:border-border/80 transition-colors" data-testid={`day-card-${date}`}>
      {/* Day header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="text-center">
            <div className="text-xs text-muted-foreground">{dayName}</div>
            <div className="text-lg font-bold text-foreground tabular-nums leading-tight">{dayNum}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">{month}</div>
            <div className="text-sm font-medium text-foreground">{completedCount}/{totalWork || workLogs.length} completed</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold tabular-nums" style={{ color: progressPct >= 80 ? "hsl(142 70% 45%)" : progressPct >= 50 ? "hsl(31 95% 55%)" : "hsl(0 72% 51%)" }}>
            {progressPct}%
          </div>
          <div className="text-xs text-muted-foreground">done</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-4 pt-3 pb-0">
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${progressPct}%`,
              background: progressPct >= 80 ? "hsl(142 70% 45%)" : progressPct >= 50 ? "hsl(31 95% 55%)" : "hsl(234 89% 66%)",
            }}
          />
        </div>
      </div>

      {/* Log list */}
      <div className="p-3 space-y-1">
        {workLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-2">No activity logged</p>
        ) : (
          workLogs.map((log) => {
            const block = blocks.find((b) => b.id === log.blockId);
            return (
              <div key={log.id} className="flex items-center gap-2 py-1" data-testid={`log-entry-${log.id}`}>
                {STATUS_ICONS[log.status] || STATUS_ICONS.pending}
                <span className="text-xs text-foreground/80 flex-1 truncate">{block?.label || "Block"}</span>
                <span className={cn("text-xs px-1.5 py-0.5 rounded border", STATUS_COLORS[log.status])}>{log.status}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const { data: recentData, isLoading } = useQuery<{ date: string; logs: DailyLog[] }[]>({
    queryKey: ["/api/stats/recent"],
    queryFn: () => apiRequest("GET", "/api/stats/recent?days=30").then(r => r.json()),
  });

  const { data: weekdayBlocks } = useQuery<ScheduleBlock[]>({
    queryKey: ["/api/schedule-blocks", "weekday"],
    queryFn: () => apiRequest("GET", "/api/schedule-blocks?dayType=weekday").then(r => r.json()),
  });

  const { data: saturdayBlocks } = useQuery<ScheduleBlock[]>({
    queryKey: ["/api/schedule-blocks", "saturday"],
    queryFn: () => apiRequest("GET", "/api/schedule-blocks?dayType=saturday").then(r => r.json()),
  });

  const allBlocks = [...(weekdayBlocks || []), ...(saturdayBlocks || [])];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border px-6 py-4 bg-card/50">
        <h1 className="text-lg font-semibold text-foreground">History</h1>
        <p className="text-sm text-muted-foreground">Past 30 days of activity</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-xl" />
            ))}
          </div>
        ) : !recentData || recentData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <CalendarDays size={40} className="text-muted-foreground mb-3 opacity-40" />
            <h2 className="text-base font-semibold text-foreground">No history yet</h2>
            <p className="text-sm text-muted-foreground mt-1">Start logging your daily blocks on the Today page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentData.map(({ date, logs }) => (
              <DayCard key={date} date={date} logs={logs} blocks={allBlocks} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
