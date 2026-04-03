import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { DailyLog, ScheduleBlock } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, TrendingUp, Target, Zap } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { format, parseISO, subDays } from "date-fns";
import { cn } from "@/lib/utils";

const CAT_COLORS: Record<string, string> = {
  react:     "hsl(199 89% 48%)",
  dashboard: "hsl(31 95% 55%)",
  shule:     "hsl(270 70% 65%)",
  kids:      "hsl(142 70% 45%)",
  admin:     "hsl(215 25% 50%)",
};
const CAT_LABELS: Record<string, string> = {
  react: "React Learning", dashboard: "Edugamez Dashboard",
  shule: "Shule Yangu", kids: "Edugamez Kids", admin: "Admin",
};

function StatCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={cn("p-2 rounded-lg", color ? `bg-${color}/10` : "bg-primary/10")}>
          <Icon size={16} className={color ? `text-${color}` : "text-primary"} />
        </div>
      </div>
      <div className="text-2xl font-bold text-foreground tabular-nums count-anim mb-0.5">{value}</div>
      <div className="text-sm font-medium text-foreground">{label}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

export default function StatsPage() {
  const { data: recentData, isLoading } = useQuery<{ date: string; logs: DailyLog[] }[]>({
    queryKey: ["/api/stats/recent"],
    queryFn: () => apiRequest("GET", "/api/stats/recent?days=30").then(r => r.json()),
  });

  const { data: weekdayBlocks } = useQuery<ScheduleBlock[]>({
    queryKey: ["/api/schedule-blocks", "weekday"],
    queryFn: () => apiRequest("GET", "/api/schedule-blocks?dayType=weekday").then(r => r.json()),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-shrink-0 border-b border-border px-6 py-4 bg-card/50">
          <h1 className="text-lg font-semibold text-foreground">Stats</h1>
        </div>
        <div className="p-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      </div>
    );
  }

  const allLogs = recentData?.flatMap((d) => d.logs) || [];
  const activeDays = recentData?.length || 0;
  const completedLogs = allLogs.filter((l) => l.status === "completed");
  const totalDaysTracked = recentData?.length || 0;

  // Completion rate
  const completionRate = allLogs.length > 0
    ? Math.round((completedLogs.length / allLogs.length) * 100) : 0;

  // Best streak (consecutive days with >50% completion)
  let streak = 0, bestStreak = 0;
  const workBlocks = (weekdayBlocks || []).filter((b) => b.category !== "break");
  if (recentData) {
    const sorted = [...recentData].sort((a, b) => a.date.localeCompare(b.date));
    for (const { logs } of sorted) {
      const comp = logs.filter((l) => l.status === "completed").length;
      const pct = workBlocks.length > 0 ? (comp / workBlocks.length) * 100 : 0;
      if (pct >= 50) { streak++; bestStreak = Math.max(bestStreak, streak); }
      else streak = 0;
    }
  }

  // Per-category completion counts
  const catStats: Record<string, { completed: number; total: number }> = {};
  for (const cat of ["react", "dashboard", "shule", "kids", "admin"]) {
    const catBlocks = (weekdayBlocks || []).filter((b) => b.category === cat);
    const catLogs = allLogs.filter((l) => catBlocks.some((b) => b.id === l.blockId));
    catStats[cat] = {
      completed: catLogs.filter((l) => l.status === "completed").length,
      total: catLogs.length,
    };
  }

  // Last 14 days bar chart data
  const last14 = Array.from({ length: 14 }).map((_, i) => {
    const d = subDays(new Date(), 13 - i);
    const dateStr = format(d, "yyyy-MM-dd");
    const dayData = recentData?.find((r) => r.date === dateStr);
    const comp = dayData?.logs.filter((l) => l.status === "completed").length || 0;
    return { day: format(d, "EEE"), date: dateStr, completed: comp };
  });

  const maxCompleted = Math.max(...last14.map((d) => d.completed), 1);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border px-6 py-4 bg-card/50">
        <h1 className="text-lg font-semibold text-foreground">Stats</h1>
        <p className="text-sm text-muted-foreground">Your progress at a glance</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 rounded-lg bg-primary/10"><Target size={16} className="text-primary" /></div>
            </div>
            <div className="text-2xl font-bold text-foreground tabular-nums count-anim mb-0.5">{completionRate}%</div>
            <div className="text-sm font-medium text-foreground">Completion Rate</div>
            <div className="text-xs text-muted-foreground mt-0.5">{completedLogs.length} of {allLogs.length} blocks</div>
          </div>

          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 rounded-lg bg-green-500/10"><TrendingUp size={16} className="text-green-400" /></div>
            </div>
            <div className="text-2xl font-bold text-green-400 tabular-nums count-anim mb-0.5">{activeDays}</div>
            <div className="text-sm font-medium text-foreground">Days Logged</div>
            <div className="text-xs text-muted-foreground mt-0.5">last 30 days</div>
          </div>

          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 rounded-lg bg-orange-500/10"><Zap size={16} className="text-orange-400" /></div>
            </div>
            <div className="text-2xl font-bold text-orange-400 tabular-nums count-anim mb-0.5">{bestStreak}</div>
            <div className="text-sm font-medium text-foreground">Best Streak</div>
            <div className="text-xs text-muted-foreground mt-0.5">consecutive days &gt;50%</div>
          </div>

          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 rounded-lg bg-primary/10"><BarChart3 size={16} className="text-primary" /></div>
            </div>
            <div className="text-2xl font-bold text-foreground tabular-nums count-anim mb-0.5">{completedLogs.length}</div>
            <div className="text-sm font-medium text-foreground">Total Completed</div>
            <div className="text-xs text-muted-foreground mt-0.5">all time blocks done</div>
          </div>
        </div>

        {/* Activity chart */}
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Activity — Last 14 Days</h2>
            <p className="text-xs text-muted-foreground">Blocks completed per day</p>
          </div>
          {allLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <BarChart3 size={32} className="opacity-30 mb-2" />
              <p className="text-xs">Start logging to see your chart here.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={last14} barSize={16} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(215 15% 55%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(215 15% 55%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(222 40% 11%)", border: "1px solid hsl(222 25% 20%)", borderRadius: "8px", fontSize: "12px" }}
                  labelStyle={{ color: "hsl(215 20% 75%)" }}
                  itemStyle={{ color: "hsl(234 89% 66%)" }}
                />
                <Bar dataKey="completed" radius={[3, 3, 0, 0]}>
                  {last14.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.completed >= maxCompleted * 0.8 ? "hsl(142 70% 45%)" : "hsl(234 89% 66%)"}
                      fillOpacity={entry.completed === 0 ? 0.2 : 0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Per-category breakdown */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Progress by Project</h2>
          <div className="space-y-3">
            {Object.entries(catStats)
              .filter(([, s]) => s.total > 0)
              .map(([cat, { completed, total }]) => {
                const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                return (
                  <div key={cat} data-testid={`cat-stat-${cat}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-foreground">{CAT_LABELS[cat]}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">{completed}/{total} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: CAT_COLORS[cat] || "hsl(234 89% 66%)" }}
                      />
                    </div>
                  </div>
                );
              })}
            {Object.values(catStats).every((s) => s.total === 0) && (
              <p className="text-xs text-muted-foreground text-center py-4">
                No data yet — start tracking to see your breakdown.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
