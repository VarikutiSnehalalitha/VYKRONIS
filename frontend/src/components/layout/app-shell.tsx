"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BrainCircuit,
  GitBranch,
  LayoutDashboard,
  Menu,
  Moon,
  OctagonAlert,
  Plug,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sun,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import { Badge, Button, Select } from "@/components/ui/primitives";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/service-health", label: "Service Health", icon: Activity },
  { href: "/infrastructure", label: "Infrastructure", icon: Server },
  { href: "/observability", label: "Observability", icon: Terminal },
  { href: "/investigations", label: "AI Investigations", icon: BrainCircuit },
  { href: "/remediation", label: "Remediation Center", icon: Wrench },
  { href: "/deployments", label: "Deployment Intel", icon: GitBranch },
  { href: "/analytics", label: "Analytics & Reports", icon: BarChart3 },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/audit", label: "Audit & Compliance", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const {
    theme,
    toggleTheme,
    demoMode,
    user,
    organizations,
    selectedOrgId,
    setSelectedOrg,
    selectedEnv,
    setSelectedEnv,
    dateRange,
    setDateRange,
    killSwitchActive,
    notifications,
    markAllNotificationsRead,
  } = useAppStore();

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-border bg-surface transition-transform lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded border border-accent-violet/50 bg-accent-violet/15 text-accent-violet-soft">
              <BrainCircuit className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-[0.14em] text-text-primary">VYKRONIS</div>
              <div className="text-[9px] font-medium uppercase tracking-widest text-accent-cyan">
                AI Reliability Ops
              </div>
            </div>
          </Link>
          <button
            className="lg:hidden text-text-muted hover:text-text-primary"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-accent-violet/15 text-text-primary border border-accent-violet/40"
                    : "text-text-secondary border border-transparent hover:bg-surface-elevated hover:text-text-primary"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active ? "text-accent-violet-soft" : "text-text-muted")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3 text-[11px] text-text-muted">
          <div className="flex items-center justify-between">
            <span>AI Adapter</span>
            <span className="font-mono text-[10px] text-accent-cyan">
              {demoMode ? "DEMO_DET" : "CLAUDE"}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span>Safety Gate</span>
            <span className={cn("font-mono text-[10px]", killSwitchActive ? "text-red-500" : "text-emerald-500")}>
              {killSwitchActive ? "HALTED" : "ENFORCED"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur lg:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              className="lg:hidden rounded p-1.5 text-text-secondary hover:bg-surface-elevated"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Select
              aria-label="Select organization"
              value={selectedOrgId}
              onChange={(e) => setSelectedOrg(e.target.value)}
              className="max-w-[190px] font-medium"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Select environment"
              value={selectedEnv}
              onChange={(e) => setSelectedEnv(e.target.value)}
              className="hidden sm:block"
            >
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
            </Select>

            <div className="relative hidden md:flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-text-muted" />
              <input
                type="search"
                placeholder="Search incidents, services, traces..."
                className="h-8 w-56 rounded-md border border-border bg-surface-elevated pl-8 pr-2.5 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-violet focus:outline-none xl:w-72"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select
              aria-label="Select date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="hidden sm:block"
            >
              <option value="1h">Last 1h</option>
              <option value="6h">Last 6h</option>
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7d</option>
              <option value="30d">Last 30d</option>
            </Select>

            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-status-critical text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-md border border-border bg-surface p-2 shadow-xl">
                  <div className="flex items-center justify-between border-b border-border px-2 pb-2">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      className="text-[11px] text-accent-cyan hover:underline"
                      onClick={() => {
                        markAllNotificationsRead();
                        setNotifOpen(false);
                      }}
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-1 max-h-72 space-y-1 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={cn(
                          "rounded px-2 py-2 text-xs border border-transparent",
                          !n.read && "bg-surface-elevated border-border"
                        )}
                      >
                        <div className="font-medium text-text-primary">{n.title}</div>
                        <div className="mt-0.5 text-[10px] text-text-muted">{n.timestamp}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Button variant="ghost" size="sm" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Link
              href="/settings"
              className="hidden sm:flex items-center gap-2 rounded-md border border-border bg-surface-elevated px-2 py-1 text-xs hover:border-accent-violet/50"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded bg-accent-violet/20 text-[10px] font-bold text-accent-violet-soft">
                {(user?.fullName || "E").charAt(0)}
              </div>
              <span className="max-w-[100px] truncate font-medium">{user?.fullName || "Guest"}</span>
            </Link>
          </div>
        </header>

        {/* Banners */}
        {killSwitchActive && (
          <div className="flex items-center justify-between border-b border-red-500/40 bg-red-500/15 px-5 py-2 text-xs text-red-400">
            <div className="flex items-center gap-2 font-semibold">
              <OctagonAlert className="h-4 w-4" />
              EMERGENCY KILL SWITCH ACTIVE — All automated and manual remediation executions are blocked.
            </div>
            <Link href="/remediation" className="underline">
              Manage
            </Link>
          </div>
        )}

        {demoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/25 bg-cyan-500/10 px-5 py-1.5 text-[11px] text-cyan-600 dark:text-cyan-300">
            <div className="flex items-center gap-2">
              <Badge className="border-cyan-500/40 bg-cyan-500/20 text-cyan-700 dark:text-cyan-200">
                DEMO DATA MODE
              </Badge>
              <span>
                Displaying synthetic telemetry and deterministic AI adapter results — clearly separated from production.
              </span>
            </div>
            <Link href="/settings" className="font-medium underline">
              Configure Live API
            </Link>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-5">{children}</main>
      </div>
    </div>
  );
}
