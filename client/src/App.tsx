import { Switch, Route, Router, Link, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import TodayPage from "@/pages/today";
import HistoryPage from "@/pages/history";
import StatsPage from "@/pages/stats";
import NotFound from "@/pages/not-found";
import {
  CalendarDays,
  BarChart3,
  CheckCircle2,
  History,
} from "lucide-react";
import { cn } from "@/lib/utils";

function NavItem({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  const [location] = useLocation();
  const active = location === href || (href === "/" && location === "");
  return (
    <Link href={href}>
      <div
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer",
          active
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
        data-testid={`nav-${label.toLowerCase().replace(/\s/g, "-")}`}
      >
        <Icon size={16} />
        <span>{label}</span>
      </div>
    </Link>
  );
}

function Sidebar() {
  return (
    <aside className="w-56 flex-shrink-0 border-r border-border bg-[hsl(var(--sidebar-background))] flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-label="WorkTrack logo" fill="none">
            <rect width="32" height="32" rx="8" fill="hsl(234 89% 66%)"/>
            <rect x="8" y="10" width="16" height="3" rx="1.5" fill="white"/>
            <rect x="8" y="15" width="10" height="3" rx="1.5" fill="white" opacity="0.7"/>
            <rect x="8" y="20" width="13" height="3" rx="1.5" fill="white" opacity="0.4"/>
            <circle cx="24" cy="22" r="5" fill="hsl(142 70% 45%)"/>
            <path d="M21.5 22l1.5 1.5L25.5 20" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <div>
            <div className="text-sm font-semibold text-foreground leading-tight">WorkTrack</div>
            <div className="text-xs text-muted-foreground">Ibrahim's Tracker</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">Workspace</div>
        <NavItem href="/" icon={CheckCircle2} label="Today" />
        <NavItem href="/history" icon={History} label="History" />
        <NavItem href="/stats" icon={BarChart3} label="Stats" />
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">I</div>
          <div>
            <div className="text-xs font-medium text-foreground">Ibrahim</div>
            <div className="text-xs text-muted-foreground">CS Student · Tanzania</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router hook={useHashLocation}>
        <Layout>
          <Switch>
            <Route path="/" component={TodayPage} />
            <Route path="/history" component={HistoryPage} />
            <Route path="/stats" component={StatsPage} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
