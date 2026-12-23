"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Clock,
  GitBranch,
  Layers,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DEMO_ALERTS,
  DEMO_APPLICATIONS,
  DEMO_AUDIT_LOGS,
  DEMO_DEPLOYMENTS,
  DEMO_INFRA,
  DEMO_INVESTIGATIONS,
  DEMO_SERVICES,
  DEMO_TREND_SERIES,
} from "@/lib/demo-data";
import { useAppStore } from "@/store/app-store";
import { formatDuration, formatRelativeTime } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  HealthBadge,
  SeverityBadge,
} from "@/components/ui/primitives";

export default function OverviewPage() {
  const { incidents, remediations } = useAppStore();

  const healthyCount = DEMO_SERVICES.filter((s) => s.healthStatus === "HEALTHY").length;
  const degradedCount = DEMO_SERVICES.filter((s) => s.healthStatus === "DEGRADED").length;
  const criticalCount = DEMO_SERVICES.filter((s) => s.healthStatus === "CRITICAL").length;
  const openIncidents = incidents.filter((i) => !["RESOLVED", "CLOSED"].includes(i.status));
  const pendingApprovals = remediations.filter((r) => r.status === "PENDING_APPROVAL").length;
  const avgAvailability = (
    DEMO_SERVICES.reduce((acc, s) => acc + s.availabilityPct, 0) / DEMO_SERVICES.length
  ).toFixed(2);
  const avgMttd = Math.round(
    incidents.reduce((acc, i) => acc + i.mttdSeconds, 0) / Math.max(incidents.length, 1)
  );
  const resolvedWithMttr = incidents.filter((i) => i.mttrSeconds);
  const avgMttr = Math.round(
    resolvedWithMttr.reduce((acc, i) => acc + (i.mttrSeconds || 0), 0) / Math.max(resolvedWithMttr.length, 1)
  );

  const kpis = [
    { label: "Applications", value: DEMO_APPLICATIONS.length, sub: "5 tiers monitored", icon: Layers, accent: "text-accent-cyan" },
    { label: "Services", value: DEMO_SERVICES.length, sub: `${healthyCount} healthy · ${degradedCount} degraded · ${criticalCount} crit`, icon: Activity, accent: "text-emerald-400" },
    { label: "Open Incidents", value: openIncidents.length, sub: `${incidents.filter((i) => i.severity === "P1" && i.status !== "RESOLVED").length} active P1`, icon: AlertTriangle, accent: "text-red-400" },
    { label: "Pending Approvals", value: pendingApprovals, sub: "Policy-gated actions", icon: Wrench, accent: "text-amber-400" },
    { label: "Active AI Runs", value: DEMO_INVESTIGATIONS.length, sub: "LangGraph workflow", icon: BrainCircuit, accent: "text-accent-violet-soft" },
    { label: "Availability", value: `${avgAvailability}%`, sub: "Rolling 24h SLA", icon: ShieldAlert, accent: "text-emerald-400" },
    { label: "MTTD", value: formatDuration(avgMttd), sub: "Mean time to detect", icon: Clock, accent: "text-accent-cyan" },
    { label: "MTTR", value: formatDuration(avgMttr), sub: "Mean time to resolve", icon: Clock, accent: "text-accent-violet-soft" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Operations Command Center</h1>
          <p className="text-xs text-text-secondary">
            Real-time application reliability, anomaly detection, AI investigations, and controlled remediation.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/incidents"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 font-medium hover:border-accent-violet/60"
          >
            View Incidents <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/investigations"
            className="inline-flex items-center gap-1 rounded-md bg-accent-violet px-3 py-1.5 font-medium text-white hover:bg-accent-violet-soft"
          >
            AI Investigation Center
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                    {kpi.label}
                  </span>
                  <Icon className={`h-4 w-4 ${kpi.accent}`} />
                </div>
                <div className="mt-1.5 text-2xl font-bold tabular-nums">{kpi.value}</div>
                <div className="mt-0.5 text-[11px] text-text-secondary">{kpi.sub}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>p95 Latency &amp; Error Rate Trends (24h)</CardTitle>
            <span className="font-mono text-[10px] text-accent-cyan">ms / %</span>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO_TREND_SERIES}>
                <defs>
                  <linearGradient id="latGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="errGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="time" stroke="#6e7b94" fontSize={11} />
                <YAxis stroke="#6e7b94" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="latencyP95" name="p95 Latency (ms)" stroke="#8b5cf6" fill="url(#latGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="errorRate" name="Error Rate (%)" stroke="#06b6d4" fill="url(#errGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Incident Volume Trend</CardTitle>
            <span className="font-mono text-[10px] text-text-muted">2h buckets</span>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_TREND_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="time" stroke="#6e7b94" fontSize={10} />
                <YAxis stroke="#6e7b94" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="incidents" name="Incidents" fill="#7c3aed" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Operational Grids */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Recent Alerts</CardTitle>
            <Link href="/observability" className="text-[11px] text-accent-cyan hover:underline">
              Explorer
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {DEMO_ALERTS.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="truncate font-medium">{a.title}</div>
                  <div className="font-mono text-[10px] text-text-muted">
                    {a.serviceName} · {a.detectionMethod} · obs={a.observedValue}
                  </div>
                </div>
                <SeverityBadge severity={a.severity} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Deployments</CardTitle>
            <Link href="/deployments" className="text-[11px] text-accent-cyan hover:underline">
              All deploys
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {DEMO_DEPLOYMENTS.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium">
                    <GitBranch className="h-3.5 w-3.5 text-accent-cyan" />
                    <span className="truncate">{d.serviceName}</span>
                    <span className="font-mono text-[10px] text-text-muted">{d.versionTag}</span>
                  </div>
                  <div className="truncate text-[10px] text-text-muted">{d.commitMessage}</div>
                </div>
                <HealthBadge status={d.status === "FAILED" ? "CRITICAL" : "HEALTHY"} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Infrastructure Utilization</CardTitle>
            <Link href="/infrastructure" className="text-[11px] text-accent-cyan hover:underline">
              Clusters
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            {DEMO_INFRA.slice(0, 4).map((r) => (
              <div key={r.id} className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="truncate font-mono text-[11px]">{r.name}</span>
                  <span className="tabular-nums text-[10px] text-text-secondary">
                    CPU {r.cpuUtilPct}% · MEM {r.memoryUtilPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className={`h-full rounded-full ${r.cpuUtilPct > 85 ? "bg-status-critical" : r.cpuUtilPct > 70 ? "bg-status-degraded" : "bg-accent-cyan"}`}
                    style={{ width: `${Math.min(100, r.cpuUtilPct)}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="border-t border-border pt-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">Recent Activity</div>
              <div className="mt-1.5 space-y-1 text-[11px] text-text-secondary">
                {DEMO_AUDIT_LOGS.slice(0, 2).map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{a.action}: {a.resourceId}</span>
                    <span className="shrink-0 text-[10px] text-text-muted">{formatRelativeTime(a.occurredAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
