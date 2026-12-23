"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DEMO_SERVICES, DEMO_TREND_SERIES } from "@/lib/demo-data";
import { Card, CardContent, CardHeader, CardTitle, HealthBadge } from "@/components/ui/primitives";

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const svc = DEMO_SERVICES.find((s) => s.id === params.id) || DEMO_SERVICES[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/service-health" className="rounded border border-border p-1.5 hover:bg-surface-elevated">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-mono text-base font-bold">{svc.name}</h1>
            <HealthBadge status={svc.healthStatus} />
          </div>
          <p className="text-xs text-text-secondary">
            {svc.applicationName} · {svc.language} · {svc.version} · Owner: {svc.ownerEmail}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Availability", `${svc.availabilityPct}%`],
          ["Request Rate", `${svc.requestRateRps} rps`],
          ["Error Rate", `${svc.errorRatePct}%`],
          ["p95 Latency", `${svc.latencyP95Ms} ms`],
        ].map(([label, val]) => (
          <Card key={label}>
            <CardContent className="p-3">
              <div className="text-[10px] uppercase tracking-wider text-text-muted">{label}</div>
              <div className="mt-1 text-xl font-bold tabular-nums">{val}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Historical Latency &amp; Availability Trend</CardTitle></CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={DEMO_TREND_SERIES}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="time" stroke="#6e7b94" fontSize={11} />
              <YAxis stroke="#6e7b94" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border)", fontSize: "12px" }} />
              <Area type="monotone" dataKey="latencyP95" name="p95 Latency (ms)" stroke="#8b5cf6" fill="rgba(139,92,246,0.2)" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
