"use client";

import { Server } from "lucide-react";
import { DEMO_INFRA } from "@/lib/demo-data";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function InfrastructurePage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Infrastructure Monitoring</h1>
          <p className="text-xs text-text-secondary">
            Kubernetes clusters, nodes, pods, databases, and caches — synthetic demo data clearly labeled.
          </p>
        </div>
        <Badge className="border-cyan-500/40 bg-cyan-500/15 text-cyan-500">Cluster: eks-prod-us-east-1 (K8s 1.31)</Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {DEMO_INFRA.map((res) => (
          <Card key={res.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-accent-cyan" />
                <CardTitle>{res.resourceType}</CardTitle>
              </div>
              <Badge
                className={
                  res.status === "CRASHLOOP"
                    ? "border-red-500/40 bg-red-500/15 text-red-400"
                    : res.status === "WARNING" || res.status === "DEGRADED"
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                    : "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                }
              >
                {res.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="font-mono font-semibold">{res.name}</div>
              {[
                ["CPU", res.cpuUtilPct],
                ["Memory", res.memoryUtilPct],
                ["Disk", res.diskUtilPct],
              ].map(([label, val]) => {
                const n = Number(val);
                return (
                  <div key={String(label)} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-text-secondary">{label}</span>
                      <span className="font-mono tabular-nums">{n}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className={`h-full rounded-full ${n > 85 ? "bg-status-critical" : n > 70 ? "bg-status-degraded" : "bg-accent-cyan"}`}
                        style={{ width: `${Math.min(100, n)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center justify-between border-t border-border pt-2 text-[11px] text-text-muted">
                <span>Net: ↓{res.networkInMbps} / ↑{res.networkOutMbps} Mbps</span>
                <span className={res.restartCount > 0 ? "text-amber-400 font-semibold" : ""}>
                  Restarts: {res.restartCount}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
