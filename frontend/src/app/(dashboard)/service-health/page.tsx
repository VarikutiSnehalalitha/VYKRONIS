"use client";

import Link from "next/link";
import { Background, Controls, Edge, Node, ReactFlow } from "@xyflow/react";
import { DEMO_APPLICATIONS, DEMO_DEPENDENCIES, DEMO_SERVICES } from "@/lib/demo-data";
import { Card, CardContent, CardHeader, CardTitle, HealthBadge } from "@/components/ui/primitives";

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "svc-1": { x: 40, y: 120 },
  "svc-2": { x: 260, y: 50 },
  "svc-3": { x: 480, y: 50 },
  "svc-4": { x: 260, y: 200 },
  "svc-5": { x: 480, y: 165 },
  "svc-6": { x: 480, y: 245 },
  "svc-7": { x: 700, y: 50 },
  "svc-9": { x: 700, y: 155 },
  "svc-13": { x: 40, y: 310 },
  "svc-14": { x: 260, y: 310 },
};

export default function ServiceHealthPage() {
  const nodes: Node[] = DEMO_SERVICES.filter((s) => NODE_POSITIONS[s.id]).map((svc) => {
    const borderColor =
      svc.healthStatus === "CRITICAL" ? "#ef4444" : svc.healthStatus === "DEGRADED" ? "#f59e0b" : "#10b981";
    return {
      id: svc.id,
      position: NODE_POSITIONS[svc.id],
      data: {
        label: (
          <div className="text-left">
            <div className="font-mono text-[11px] font-semibold">{svc.name}</div>
            <div className="text-[10px] opacity-75">
              p95 {svc.latencyP95Ms}ms · err {svc.errorRatePct}%
            </div>
          </div>
        ),
      },
      style: {
        background: "var(--surface-elevated)",
        color: "var(--text-primary)",
        border: `1.5px solid ${borderColor}`,
        borderRadius: 6,
        padding: "8px 10px",
        width: 175,
      },
    };
  });

  const edges: Edge[] = DEMO_DEPENDENCIES.map((d) => ({
    id: d.id,
    source: d.sourceServiceId,
    target: d.targetServiceId,
    label: `${d.protocol} · ${d.avgLatencyMs}ms`,
    animated: d.errorRatePct > 1.0,
    style: { stroke: d.errorRatePct > 1.5 ? "#ef4444" : "#06b6d4", strokeWidth: d.isCriticalPath ? 2 : 1 },
    labelStyle: { fontSize: 9, fill: "#a1adc4" },
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Service Health &amp; Topology</h1>
        <p className="text-xs text-text-secondary">
          Live dependency map powered by React Flow across {DEMO_APPLICATIONS.length} applications and {DEMO_SERVICES.length} services.
        </p>
      </div>

      {/* Application summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {DEMO_APPLICATIONS.map((app) => (
          <Card key={app.id}>
            <CardContent className="space-y-1.5 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold">{app.name}</span>
                <HealthBadge status={app.status} />
              </div>
              <div className="text-[11px] text-text-muted">{app.ownerTeam} · {app.serviceCount} services</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Interactive Service Dependency Graph */}
      <Card>
        <CardHeader>
          <CardTitle>Interactive Service Dependency Graph</CardTitle>
          <span className="text-[10px] text-text-muted">Animated red edges indicate elevated dependency error rates</span>
        </CardHeader>
        <div className="h-[400px] w-full">
          <ReactFlow nodes={nodes} edges={edges} fitView>
            <Background color="rgba(148,163,184,0.12)" gap={20} />
            <Controls />
          </ReactFlow>
        </div>
      </Card>

      {/* Services Table */}
      <Card>
        <CardHeader>
          <CardTitle>Service Registry Metrics</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-elevated text-[10px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Availability</th>
                <th className="px-4 py-2.5">CPU / MEM</th>
                <th className="px-4 py-2.5">RPS</th>
                <th className="px-4 py-2.5">Error %</th>
                <th className="px-4 py-2.5">p95 Latency</th>
                <th className="px-4 py-2.5">DB Pool</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {DEMO_SERVICES.map((svc) => (
                <tr key={svc.id} className="hover:bg-surface-elevated/60">
                  <td className="px-4 py-2 font-mono text-[11px] font-semibold">
                    <Link href={`/service-health/${svc.id}`} className="text-accent-cyan hover:underline">
                      {svc.name}
                    </Link>
                    <span className="ml-1.5 text-[10px] font-normal text-text-muted">{svc.version}</span>
                  </td>
                  <td className="px-4 py-2"><HealthBadge status={svc.healthStatus} /></td>
                  <td className="px-4 py-2 tabular-nums">{svc.availabilityPct}%</td>
                  <td className="px-4 py-2 tabular-nums">{svc.cpuPct}% / {svc.memoryPct}%</td>
                  <td className="px-4 py-2 tabular-nums">{svc.requestRateRps}</td>
                  <td className={`px-4 py-2 tabular-nums ${svc.errorRatePct > 1 ? "text-red-400 font-semibold" : ""}`}>{svc.errorRatePct}%</td>
                  <td className={`px-4 py-2 tabular-nums ${svc.latencyP95Ms > 500 ? "text-amber-400 font-semibold" : ""}`}>{svc.latencyP95Ms}ms</td>
                  <td className={`px-4 py-2 tabular-nums ${svc.dbPoolUsedPct > 85 ? "text-red-400 font-semibold" : ""}`}>{svc.dbPoolUsedPct > 0 ? `${svc.dbPoolUsedPct}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
